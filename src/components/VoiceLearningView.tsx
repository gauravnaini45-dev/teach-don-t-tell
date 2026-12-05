import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  sendOpenSocraticMessage,
  speakTutorReply,
  submitTeachBack,
  transcribeVoiceClip,
} from '../api/platformClient';
import type { OpenSocraticMessage } from '../../server/platformAi';
import { useAuth } from '../contexts/AuthContext';
import { recordLearningSession } from '../services/learningStore';

interface VoiceTurn {
  id: string;
  role: 'learner' | 'tutor';
  text: string;
  followUp?: string;
}

interface Props {
  language: string;
}

export function VoiceLearningView({ language }: Props) {
  const { user, profile, setProfileState, notifyAchievements, pushToast } = useAuth();

  const [voiceMode, setVoiceMode] = useState<'tutor' | 'teach_back'>('tutor');
  const [topic, setTopic] = useState('Python Functions & Recursion');
  const [micPermission, setMicPermission] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [transcriptDraft, setTranscriptDraft] = useState('');
  const [turns, setTurns] = useState<VoiceTurn[]>([
    {
      id: 'v_intro',
      role: 'tutor',
      text: 'Voice Learning Mode is ready. Click the microphone to speak your explanation or question, and I will respond both on screen and aloud.',
      followUp: 'What concept would you like to talk through first?',
    },
  ]);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playSpokenReply = async (textToSpeak: string) => {
    if (!textToSpeak.trim()) return;
    setIsSpeaking(true);

    try {
      const audioRes = await speakTutorReply({ text: textToSpeak });
      const audio = new Audio(
        `data:${audioRes.mimeType || 'audio/wav'};base64,${audioRes.audioBase64}`
      );
      audioPlayerRef.current = audio;
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      await audio.play();
    } catch {
      // Fallback cleanly to browser SpeechSynthesis if Gemini TTS is unavailable
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(textToSpeak);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } else {
        setIsSpeaking(false);
      }
    }
  };

  const stopSpeaking = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const startRecording = async () => {
    setError(null);
    stopSpeaking();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermission('granted');
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 200) return;

        setIsTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const res = typeof reader.result === 'string' ? reader.result : '';
              const payload = res.includes(',') ? res.split(',')[1] : res;
              resolve(payload);
            };
            reader.onerror = () => reject(new Error('Failed to read audio clip.'));
            reader.readAsDataURL(blob);
          });

          const transcribed = await transcribeVoiceClip({
            audioBase64: base64,
            mimeType: blob.type || 'audio/webm',
            language,
          });
          if (transcribed.transcript) {
            setTranscriptDraft(transcribed.transcript);
            await handleSendTranscript(transcribed.transcript);
          } else {
            setError('Could not hear clear speech—try speaking closer to your mic or type below.');
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Voice transcription failed. You can also type your message below.'
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicPermission('denied');
      setError(
        'Microphone access was denied or unavailable. Please allow mic permissions in your browser or type your response below.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleSendTranscript = async (textInput?: string) => {
    const text = (textInput ?? transcriptDraft).trim();
    if (!text || isThinking) return;

    setIsThinking(true);
    setError(null);
    setTranscriptDraft('');

    const history: OpenSocraticMessage[] = turns.map((t) => ({
      role: t.role,
      content: t.followUp ? `${t.text} ${t.followUp}` : t.text,
    }));

    setTurns((prev) => [
      ...prev,
      { id: `vl_${Date.now()}`, role: 'learner', text },
    ]);

    try {
      let replyText = '';
      let followUpText = '';
      let score = 70;
      let label = 'Developing';
      let nextStep = `Continue practicing ${topic}.`;
      let misconception: { title: string; explanation: string } | null = null;

      if (voiceMode === 'tutor') {
        const res = await sendOpenSocraticMessage({
          topic,
          message: text,
          history,
          requestedHintLevel: 0,
          requestFullExplanation: false,
          language,
          memory: {
            learningGoal: profile?.learningGoal,
            weakTopics: profile?.weakTopics,
          },
        });
        replyText = res.reply;
        followUpText = res.guidingQuestion;
        score = res.understandingEstimate;
        label = score >= 80 ? 'Demonstrated Understanding' : 'Developing';
        nextStep = res.nextStep;
        if (res.detectedMisconception) {
          misconception = {
            title: res.detectedMisconception.title,
            explanation: res.detectedMisconception.explanation,
          };
        }
      } else {
        const res = await submitTeachBack({
          topic,
          explanation: text,
          followUpHistory: history,
          language,
          memory: {
            learningGoal: profile?.learningGoal,
            weakTopics: profile?.weakTopics,
          },
        });
        replyText = `${res.conceptualUnderstanding} (Score: ${res.learningScore}/100)`;
        followUpText = res.followUpQuestion;
        score = res.learningScore;
        label = res.understandingLabel;
        nextStep = res.nextStep;
        misconception = res.detectedMisconception;
      }

      setTurns((prev) => [
        ...prev,
        {
          id: `vt_${Date.now()}`,
          role: 'tutor',
          text: replyText,
          followUp: followUpText,
        },
      ]);

      if (autoSpeak) {
        void playSpokenReply(`${replyText} ${followUpText}`);
      }

      if (user && profile) {
        try {
          const { updatedProfile, newlyUnlocked } = await recordLearningSession(
            user,
            profile,
            {
              mode: 'voice',
              topic,
              language,
              understandingLabel: label,
              score,
              hintsUsed: 0,
              turnsUsed: 1,
              summary: `Voice ${voiceMode === 'teach_back' ? 'Teach-Back' : 'Socratic Tutor'} practice on ${topic}.`,
              nextStep,
              misconception,
            }
          );
          setProfileState(updatedProfile);
          notifyAchievements(newlyUnlocked);
        } catch (syncErr) {
          console.warn('Non-blocking Voice sync error:', syncErr);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice AI request failed.';
      setError(msg);
      pushToast({ kind: 'warning', title: 'Voice session error', description: msg });
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-violet-600 dark:text-violet-300">
            Hands-Free Speech-to-Text · Gemini Voice Synthesis · Socratic & Teach-Back
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Voice Learning Mode
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVoiceMode('tutor')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              voiceMode === 'tutor'
                ? 'bg-violet-600 text-white'
                : 'bg-white dark:bg-[#0F162E] border border-slate-200 dark:border-indigo-500/25 text-slate-600 dark:text-slate-300'
            }`}
          >
            Voice Tutor
          </button>
          <button
            type="button"
            onClick={() => setVoiceMode('teach_back')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              voiceMode === 'teach_back'
                ? 'bg-violet-600 text-white'
                : 'bg-white dark:bg-[#0F162E] border border-slate-200 dark:border-indigo-500/25 text-slate-600 dark:text-slate-300'
            }`}
          >
            Voice Teach-Back
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Voice Control Studio */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel p-6 flex flex-col items-center text-center space-y-5">
          <div className="w-full text-left">
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Active Voice Topic
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-slate-50 dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div className="py-4">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              disabled={isTranscribing || isThinking}
              onClick={() =>
                isRecording ? stopRecording() : void startRecording()
              }
              aria-label={isRecording ? 'Stop recording' : 'Start speaking'}
              className={`w-28 h-28 rounded-full flex flex-col items-center justify-center gap-1.5 font-semibold text-xs text-white shadow-xl transition-all ${
                isRecording
                  ? 'bg-rose-600 ring-8 ring-rose-500/25'
                  : 'bg-gradient-to-br from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 ring-8 ring-violet-500/15'
              } disabled:opacity-60`}
            >
              {isRecording ? (
                <>
                  <Square className="w-7 h-7 fill-current" />
                  <span>Stop</span>
                </>
              ) : micPermission === 'denied' ? (
                <>
                  <MicOff className="w-7 h-7" />
                  <span>Mic Off</span>
                </>
              ) : (
                <>
                  <Mic className="w-7 h-7" />
                  <span>Tap to Speak</span>
                </>
              )}
            </motion.button>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
              {isRecording
                ? 'Listening… click Stop when finished speaking.'
                : isTranscribing
                ? 'Transcribing your voice with Gemini…'
                : isThinking
                ? 'Thinking of your next Socratic response…'
                : isSpeaking
                ? 'Tutor is speaking aloud…'
                : 'Press the mic to speak, or type in the fallback box below.'}
            </p>
            <p className="text-[11px] text-slate-400">
              Audio is sent only when you press Stop and is never stored.
            </p>
          </div>

          <div className="w-full flex items-center justify-between pt-2 border-t border-slate-200 dark:border-indigo-500/20 text-xs">
            <button
              type="button"
              onClick={() => {
                if (isSpeaking) stopSpeaking();
                setAutoSpeak((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-300"
            >
              {autoSpeak ? (
                <Volume2 className="w-4 h-4 text-violet-500" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
              {autoSpeak ? 'Auto-speak replies: On' : 'Auto-speak replies: Off'}
            </button>
            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="text-rose-500 font-semibold hover:underline"
              >
                Mute Now
              </button>
            )}
          </div>

          {error && (
            <div className="w-full rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-500/30 p-3 text-left text-xs text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Live Voice Transcript & Manual Fallback */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-indigo-500/20 glass-panel flex flex-col h-[500px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-indigo-500/20 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Voice Dialogue
            </span>
            <span className="text-xs text-slate-400 capitalize">
              {voiceMode === 'teach_back' ? 'Teach-Back Evaluator' : 'Socratic Tutor'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 thin-scrollbar">
            {turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${
                  turn.role === 'learner' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm space-y-2 ${
                    turn.role === 'learner'
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                      : 'bg-slate-100 dark:bg-[#131C3A] border border-slate-200 dark:border-indigo-500/20 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <p className="leading-relaxed">{turn.text}</p>
                  {turn.followUp && (
                    <p className="pt-2 border-t border-slate-200/70 dark:border-indigo-400/20 text-violet-700 dark:text-violet-300 font-medium">
                      {turn.followUp}
                    </p>
                  )}
                  {turn.role === 'tutor' && (
                    <button
                      type="button"
                      onClick={() =>
                        void playSpokenReply(`${turn.text} ${turn.followUp || ''}`)
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-300"
                    >
                      <Volume2 className="w-3 h-3" />
                      Replay Audio
                    </button>
                  )}
                </div>
              </div>
            ))}

            {(isTranscribing || isThinking) && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Sparkles className="w-3.5 h-3.5 animate-spin text-violet-500" />
                {isTranscribing ? 'Transcribing audio…' : 'Generating spoken guidance…'}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendTranscript();
            }}
            className="p-4 border-t border-slate-200 dark:border-indigo-500/20 flex gap-2"
          >
            <input
              type="text"
              value={transcriptDraft}
              onChange={(e) => setTranscriptDraft(e.target.value)}
              placeholder="Or type a message if you prefer not to use a mic..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-indigo-500/25 bg-white dark:bg-[#090F22] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <button
              type="submit"
              disabled={isThinking || !transcriptDraft.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
