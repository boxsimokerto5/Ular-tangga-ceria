import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, Mic, MicOff, Send, X } from 'lucide-react';
import type { ChatMessage } from '../game/types';

// Minimal TypeScript definitions for the browser Web Speech API
interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface FloatingChatProps {
  messages: ChatMessage[];
  myClientId: string;
  onSendMessage: (text: string, viaVoice: boolean) => void;
}

const QUICK_REPLIES = ['Ayo!', 'Mantap!', 'Aduh ular!', 'Hore!'];
const MAX_MESSAGE_LENGTH = 180;

export function FloatingChat({ messages, myClientId, onSendMessage }: FloatingChatProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [usedVoice, setUsedVoice] = useState(false);
  const [autoSendVoice, setAutoSendVoice] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastMessages, setToastMessages] = useState<ChatMessage[]>([]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const lastSeenIdRef = useRef<string | null>(null);
  const openRef = useRef(open);
  openRef.current = open;
  const autoSendRef = useRef(autoSendVoice);
  autoSendRef.current = autoSendVoice;
  const onSendRef = useRef(onSendMessage);
  onSendRef.current = onSendMessage;

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore already-stopped instances
      }
    }
    setIsListening(false);
  }, []);

  // Stop active microphone when panel closes or component unmounts
  useEffect(() => {
    if (!open && isListening) {
      stopListening();
    }
  }, [open, isListening, stopListening]);

  useEffect(() => {
    return () => {
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  // Auto-scroll to latest message when chat is open
  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, open]);

  // Track unread count & show brief floating toast bubbles for incoming messages while closed
  useEffect(() => {
    if (messages.length === 0) return;
    const newest = messages[messages.length - 1];
    if (newest.id === lastSeenIdRef.current) return;
    lastSeenIdRef.current = newest.id;

    if (openRef.current) {
      setUnreadCount(0);
      return;
    }

    if (newest.senderClientId !== myClientId) {
      setUnreadCount((prev) => Math.min(99, prev + 1));
      setToastMessages((prev) => [...prev.slice(-1), newest]);
      window.setTimeout(() => {
        setToastMessages((prev) => prev.filter((m) => m.id !== newest.id));
      }, 4500);
    }
  }, [messages, myClientId]);

  const handleOpen = () => {
    setOpen(true);
    setUnreadCount(0);
    setToastMessages([]);
    setSpeechError(null);
  };

  const handleClose = () => {
    stopListening();
    setOpen(false);
    setSpeechError(null);
  };

  const submitDraft = useCallback(
    (textToSend?: string, viaVoiceFlag?: boolean) => {
      const cleaned = (textToSend ?? draft).trim().slice(0, MAX_MESSAGE_LENGTH);
      if (!cleaned) return;
      onSendRef.current(cleaned, viaVoiceFlag ?? usedVoice);
      setDraft('');
      setUsedVoice(false);
      setSpeechError(null);
    },
    [draft, usedVoice]
  );

  const toggleVoice = () => {
    setSpeechError(null);
    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError('Browser ini belum mendukung voice-to-text. Silakan ketik biasa.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'id-ID';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      let finalTranscript = '';
      let latestTranscript = '';

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError(null);
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalTranscript += (finalTranscript ? ' ' : '') + chunk.trim();
          } else {
            interim += chunk;
          }
        }
        const combined = [finalTranscript, interim.trim()].filter(Boolean).join(' ');
        latestTranscript = combined;
        setDraft(combined.slice(0, MAX_MESSAGE_LENGTH));
        setUsedVoice(true);
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setSpeechError('Izin mikrofon ditolak. Aktifkan di pengaturan browser.');
        } else if (event.error === 'no-speech') {
          setSpeechError('Suara belum terdengar. Coba ketuk mik dan bicara lagi.');
        } else if (event.error !== 'aborted') {
          setSpeechError('Gagal menangkap suara. Coba ulangi atau ketik biasa.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        const cleaned = (finalTranscript || latestTranscript).trim().slice(0, MAX_MESSAGE_LENGTH);
        if (cleaned && autoSendRef.current) {
          onSendRef.current(cleaned, true);
          setDraft('');
          setUsedVoice(false);
        }
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechError('Mikrofon tidak bisa diakses. Pastikan izin browser aktif.');
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-30 flex flex-col items-start gap-2">
      {/* Floating message toast preview when panel is closed */}
      {!open && toastMessages.length > 0 && (
        <div className="flex flex-col items-start gap-1.5">
          {toastMessages.map((msg) => (
            <button
              key={msg.id}
              type="button"
              onClick={handleOpen}
              className="animate-modal-in flex max-w-[260px] cursor-pointer items-start gap-2 rounded-2xl border-2 border-[#1f2124] bg-[#fffaf0]/95 px-3 py-2 text-left shadow-[0_6px_16px_rgba(25,45,60,0.24)] backdrop-blur-xs hover:bg-white"
            >
              <span
                style={{ backgroundColor: msg.senderColor }}
                className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
              />
              <span className="min-w-0 text-xs leading-snug text-[#2b1d0d]">
                <strong className="font-bold">{msg.senderName}:</strong>{' '}
                <span className="break-words text-[#473822]">{msg.text}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Expanded Floating Chat Panel */}
      {open ? (
        <section
          aria-label="Obrolan suara pemain"
          className="animate-modal-in flex w-[min(324px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border-[3px] border-[#1f2124] bg-[#fff9e8]/98 text-[#2d2316] shadow-[0_14px_30px_rgba(25,45,60,0.34)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b-2 border-[#e3c882] bg-gradient-to-b from-[#39b1e6] to-[#2896cc] px-3 py-2 text-white">
            <div className="flex items-center gap-1.5">
              <MessageCircle className="h-4 w-4 text-[#ffe666]" />
              <span className="text-xs font-bold tracking-tight">Obrolan Ruang</span>
            </div>
            <div className="flex items-center gap-2">
              {speechSupported && (
                <label className="flex cursor-pointer items-center gap-1 text-[10px] font-bold text-white/95 select-none">
                  <input
                    type="checkbox"
                    checked={autoSendVoice}
                    onChange={(e) => setAutoSendVoice(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#ffe666]"
                  />
                  <span>Auto-kirim</span>
                </label>
              )}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup obrolan"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="thin-scroll flex max-h-[210px] min-h-[120px] flex-col gap-1.5 overflow-y-auto px-3 py-2.5">
            {messages.length === 0 ? (
              <div className="my-auto py-4 text-center text-[11px] font-medium text-[#755b33]">
                Belum ada pesan.
                <br />
                Ketuk tombol mikrofon untuk bicara!
              </div>
            ) : (
              messages.map((msg) => {
                const mine = msg.senderClientId === myClientId;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                  >
                    {!mine && (
                      <div className="mb-0.5 flex items-center gap-1 px-1 text-[10px] font-bold text-[#5c4829]">
                        <span
                          style={{ backgroundColor: msg.senderColor }}
                          className="h-2 w-2 rounded-full"
                        />
                        <span>{msg.senderName}</span>
                      </div>
                    )}
                    <div
                      className={`max-w-[88%] rounded-2xl px-2.5 py-1.5 text-xs leading-snug shadow-xs ${
                        mine
                          ? 'rounded-br-sm border border-[#cf9226] bg-[#ffeb99] text-[#2b1d0d]'
                          : 'rounded-bl-sm border border-[#e3c882] bg-white text-[#2b1d0d]'
                      }`}
                    >
                      <span className="break-words">{msg.text}</span>
                      {msg.viaVoice && (
                        <Mic
                          className="ml-1 inline h-3 w-3 align-[-1px] text-[#1d6fa5]/80"
                          aria-label="Pesan suara"
                        />
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={listEndRef} />
          </div>

          {/* Quick Reactions */}
          <div className="flex flex-wrap gap-1 border-t border-[#ebd394] bg-[#fff3cf]/55 px-2.5 py-1.5">
            {QUICK_REPLIES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => submitDraft(phrase, false)}
                className="cursor-pointer rounded-full border border-[#d4b672] bg-white px-2 py-0.5 text-[10px] font-bold text-[#4e3b1c] transition-colors hover:border-[#b97714] hover:bg-[#ffdd64]"
              >
                {phrase}
              </button>
            ))}
          </div>

          {/* Live Voice Status or Error */}
          {(isListening || speechError) && (
            <div
              className={`px-3 py-1.5 text-[11px] font-semibold ${
                isListening
                  ? 'bg-[#fdeae8] text-[#b2291e]'
                  : 'bg-[#fff2c2] text-[#8a5206]'
              }`}
            >
              {isListening ? '● Mendengarkan... silakan bicara Bahasa Indonesia' : speechError}
            </div>
          )}

          {/* Voice + Text Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitDraft();
            }}
            className="flex items-center gap-1.5 border-t-2 border-[#e3c882] bg-[#fffaf0] p-2"
          >
            <button
              type="button"
              onClick={toggleVoice}
              aria-label={isListening ? 'Hentikan rekaman suara' : 'Bicara untuk mengetik'}
              title={isListening ? 'Hentikan suara' : 'Voice to Text (Bahasa Indonesia)'}
              className={`relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-[#1f2124] transition-all focus-visible:outline-2 focus-visible:outline-[#32a4de] ${
                isListening
                  ? 'bg-[#dc3532] text-white shadow-[0_2px_0_#7f1d1d]'
                  : 'bg-[#32a4de] text-white shadow-[0_2px_0_#1f2124] hover:bg-[#46b3eb]'
              }`}
            >
              {isListening && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 animate-ping rounded-xl bg-[#dc3532]/50"
                />
              )}
              {isListening ? <MicOff className="h-4 w-4 relative" /> : <Mic className="h-4 w-4 relative" />}
            </button>

            <input
              type="text"
              maxLength={MAX_MESSAGE_LENGTH}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (usedVoice && e.target.value.trim() === '') setUsedVoice(false);
              }}
              placeholder={isListening ? 'Mendengarkan...' : 'Bicara / ketik pesan...'}
              className="min-w-0 flex-1 rounded-xl border-2 border-[#d7b56a] bg-white px-2.5 py-2 text-xs font-medium text-[#1f2124] placeholder:text-[#9c8c6f] focus:border-[#32a4de] focus:outline-none"
            />

            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Kirim pesan"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-[#1f2124] bg-[#f8e14b] text-[#1f2124] shadow-[0_2px_0_#1f2124] transition-all hover:bg-[#ffe95e] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      ) : (
        /* Collapsed Floating Button */
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Buka obrolan suara"
          title="Obrolan Suara (Voice-to-Text)"
          className="relative flex h-12 cursor-pointer items-center gap-2 rounded-full border-[3px] border-[#1f2124] bg-gradient-to-b from-[#39b1e6] to-[#2896cc] px-4 text-xs font-bold text-white shadow-[0_6px_0_rgba(31,33,36,0.22)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32a4de]"
        >
          <MessageCircle className="h-5 w-5 text-[#ffe666]" />
          <span className="hidden sm:inline">Obrolan</span>
          <Mic className="h-3.5 w-3.5 opacity-90" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-[#1f2124] bg-[#dc3532] px-1 font-mono text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
