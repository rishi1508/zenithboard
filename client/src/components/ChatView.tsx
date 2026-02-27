import { useState, useEffect, useRef, useCallback } from 'react';
import { Bot, Loader2, Send, Mic, MicOff, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import * as api from '../api';
import { sendChatStream } from '../api';
import { useVoiceCapture } from '../hooks/useVoiceCapture';
import type { ChatMessage } from '../types';

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-[#252525] px-4 py-3 rounded-2xl">
        <div className="flex items-center gap-2 mb-1 text-indigo-400 text-xs font-medium">
          <Bot className="w-3 h-3" />Zenith
        </div>
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
          <span className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
          <span className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
        </div>
      </div>
    </div>
  );
}

export function ChatView() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [voiceState, voiceActions] = useVoiceCapture();

  // Append voice transcript to input when done
  useEffect(() => {
    if (voiceState.transcript && !voiceState.isListening) {
      setInput(prev => prev ? `${prev} ${voiceState.transcript}` : voiceState.transcript);
      voiceActions.resetTranscript();
      textareaRef.current?.focus();
    }
  }, [voiceState.transcript, voiceState.isListening, voiceActions]);

  useEffect(() => {
    api.getChatHistory().then(setMessages);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, streamingContent]);

  // Auto-resize textarea and scroll to bottom
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const maxHeight = 200;
      const newHeight = Math.min(textarea.scrollHeight, maxHeight);
      textarea.style.height = newHeight + 'px';
      // Scroll to bottom of textarea to show latest content
      textarea.scrollTop = textarea.scrollHeight;
    }
  }, []);

  useEffect(() => {
    adjustTextareaHeight();
  }, [input, adjustTextareaHeight]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const userMsg = input.trim();
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setSending(true);
    setIsStreaming(true);
    setStreamingContent('');
    
    // Add user message
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: userMsg, created_at: new Date().toISOString() }]);
    
    try {
      let finalId = '';
      let fullContent = '';
      
      for await (const chunk of sendChatStream(userMsg)) {
        if (chunk.content) {
          fullContent += chunk.content;
          setStreamingContent(fullContent);
        }
        if (chunk.id) {
          finalId = chunk.id;
        }
        if (chunk.done) {
          // Add the complete assistant message
          setMessages(prev => [...prev, { 
            id: finalId || Date.now().toString(), 
            role: 'assistant', 
            content: fullContent || chunk.content || 'Empty response', 
            created_at: new Date().toISOString() 
          }]);
          setStreamingContent('');
          setIsStreaming(false);
        }
      }
    } catch (e) {
      console.error('Stream error:', e);
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', content: 'Failed to connect. Try again.', created_at: new Date().toISOString() }]);
      setStreamingContent('');
      setIsStreaming(false);
    }
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-full flex flex-col animate-fadeIn min-h-0">
      <div className="flex-shrink-0 mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold mb-1">Chat with Zenith</h2>
          <p className="text-zinc-500">Ask me to create tasks, capture ideas, or just chat.</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={async () => {
              if (confirm('Clear chat history?')) {
                await api.clearChatHistory();
                setMessages([]);
              }
            }}
            className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            title="Clear chat history"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        )}
      </div>
      <div className="flex-1 min-h-0 bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl p-4 overflow-y-auto mb-4">
        {messages.length === 0 && !sending ? (
          <div className="h-full flex flex-col items-center justify-center text-zinc-500">
            <Bot className="w-12 h-12 mb-4 text-indigo-400" />
            <p className="mb-6">Start a conversation with Zenith</p>
            <div className="grid grid-cols-2 gap-2 max-w-md">
              {[
                { emoji: '📝', text: 'Create a new task' },
                { emoji: '💡', text: 'Add an idea' },
                { emoji: '📅', text: "What's due today?" },
                { emoji: '📊', text: 'Show my stats' },
                { emoji: '🎯', text: 'What should I focus on?' },
                { emoji: '✅', text: 'What did I complete recently?' },
              ].map((suggestion, i) => (
                <button
                  key={i}
                  onClick={() => setInput(suggestion.text)}
                  className="px-3 py-2 text-sm bg-[#252525] hover:bg-[#2e2e2e] border border-[#2e2e2e] rounded-lg text-left transition-colors"
                >
                  <span className="mr-2">{suggestion.emoji}</span>
                  {suggestion.text}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[70%] px-4 py-3 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-[#252525] text-zinc-200'}`}>
                  {msg.role === 'assistant' && <div className="flex items-center gap-2 mb-1 text-indigo-400 text-xs font-medium"><Bot className="w-3 h-3" />Zenith</div>}
                  {msg.role === 'assistant' ? (
                    <div className="text-sm prose prose-invert prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0 prose-code:bg-[#1a1a1a] prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-[#1a1a1a] prose-pre:p-3">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}
            {/* Streaming message */}
            {isStreaming && streamingContent && (
              <div className="flex justify-start">
                <div className="max-w-[70%] px-4 py-3 rounded-2xl bg-[#252525] text-zinc-200">
                  <div className="flex items-center gap-2 mb-1 text-indigo-400 text-xs font-medium">
                    <Bot className="w-3 h-3" />
                    <span>Zenith</span>
                    <Loader2 className="w-3 h-3 animate-spin ml-1" />
                  </div>
                  <div className="text-sm prose prose-invert prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 prose-ol:my-1 prose-li:my-0 prose-code:bg-[#1a1a1a] prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-[#1a1a1a] prose-pre:p-3">
                    <ReactMarkdown>{streamingContent}</ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
            {/* Typing indicator when waiting for first chunk */}
            {sending && !streamingContent && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
      <div className="flex-shrink-0 flex flex-col gap-2">
        {/* Voice status bar */}
        {voiceState.isListening && (
          <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
            <span>Listening...</span>
            {voiceState.interimTranscript && (
              <span className="text-zinc-400 italic truncate">"{voiceState.interimTranscript}"</span>
            )}
          </div>
        )}
        {voiceState.error && (
          <div className="px-3 py-2 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400 text-sm">
            {voiceState.error}
          </div>
        )}
        <div className="flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={voiceState.isListening ? "Speak your message..." : "Message Zenith... (Shift+Enter for new line)"}
            rows={1}
            className="flex-1 min-h-[48px] max-h-[200px] px-4 py-3 bg-[#1a1a1a] border border-[#2e2e2e] rounded-xl focus:outline-none focus:border-indigo-500 resize-none overflow-y-auto"
          />
          {voiceState.isSupported && (
            <button
              onClick={voiceState.isListening ? voiceActions.stopListening : voiceActions.startListening}
              disabled={sending}
              className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                voiceState.isListening
                  ? 'bg-red-600 hover:bg-red-500 animate-pulse'
                  : 'bg-[#252525] hover:bg-[#2e2e2e] border border-[#2e2e2e]'
              } disabled:opacity-50`}
              title={voiceState.isListening ? 'Stop recording' : 'Voice input'}
            >
              {voiceState.isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          )}
          <button onClick={handleSend} disabled={sending} className="w-12 h-12 bg-indigo-600 hover:bg-indigo-500 rounded-xl flex items-center justify-center disabled:opacity-50 flex-shrink-0">
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
