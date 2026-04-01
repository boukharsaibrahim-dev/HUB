import React, { useEffect, useState, useRef } from 'react';
import { collection, onSnapshot, addDoc, query, orderBy, limit, where } from 'firebase/firestore';
import { db } from '../firebase';
import { User, Message } from '../types';
import { 
  MessageSquare, 
  Send, 
  Bot, 
  User as UserIcon,
  Sparkles,
  Search,
  Plus,
  FolderKanban,
  Briefcase,
  Users
} from 'lucide-react';
import { cn } from '../lib/utils';
import { GoogleGenAI } from '@google/genai';

interface Props {
  user: User;
}

export default function Chatbot({ user }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const messagesRef = collection(db, 'messages');
    const q = query(
      messagesRef, 
      where('userId', '==', user.id),
      orderBy('timestamp', 'asc'),
      limit(50)
    );
    
    const unsubscribe = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    });

    return () => unsubscribe();
  }, [user.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setLoading(true);

    try {
      // Initialize Gemini
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const model = ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              { text: `Tu es l'assistant intelligent d'une agence de marketing. L'utilisateur s'appelle ${user.prenom}. Réponds de manière professionnelle et concise. Commandes disponibles : Voir clients, Ajouter client, Voir projets, Créer tâche, Voir services. Si l'utilisateur demande une de ces actions, explique comment faire dans l'application.` },
              { text: userMessage }
            ]
          }
        ]
      });

      const response = await model;
      const botResponse = response.text || "Désolé, je n'ai pas pu traiter votre demande.";

      await addDoc(collection(db, 'messages'), {
        userId: user.id,
        message: userMessage,
        response: botResponse,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in chatbot:', error);
      await addDoc(collection(db, 'messages'), {
        userId: user.id,
        message: userMessage,
        response: "Une erreur est survenue lors de la communication avec l'IA.",
        timestamp: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { label: 'Voir clients', icon: Users },
    { label: 'Voir projets', icon: FolderKanban },
    { label: 'Voir services', icon: Briefcase },
    { label: 'Créer tâche', icon: Plus },
  ];

  return (
    <div className="h-[calc(100vh-12rem)] flex flex-col bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-blue-600 text-white">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg">
            <Bot className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Assistant Marketing</h2>
            <div className="flex items-center gap-2 text-blue-100 text-xs">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              En ligne • Prêt à vous aider
            </div>
          </div>
        </div>
        <Sparkles className="w-6 h-6 text-blue-200" />
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-gray-50/30"
      >
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
            <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mb-6 shadow-sm">
              <MessageSquare className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Bienvenue !</h3>
            <p className="text-gray-500 text-sm">
              Je suis votre assistant IA. Posez-moi des questions sur vos clients, projets ou tâches.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className="space-y-4">
            {/* User Message */}
            <div className="flex justify-end">
              <div className="max-w-[80%] bg-blue-600 text-white p-4 rounded-2xl rounded-tr-none shadow-md shadow-blue-100">
                <p className="text-sm">{msg.message}</p>
              </div>
            </div>
            {/* Bot Response */}
            <div className="flex justify-start gap-3">
              <div className="w-8 h-8 bg-white border border-gray-100 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                <Bot className="w-5 h-5 text-blue-600" />
              </div>
              <div className="max-w-[80%] bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-none shadow-sm">
                <p className="text-sm text-gray-800 whitespace-pre-wrap">{msg.response}</p>
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start gap-3 animate-pulse">
            <div className="w-8 h-8 bg-gray-200 rounded-xl"></div>
            <div className="w-32 h-12 bg-gray-200 rounded-2xl rounded-tl-none"></div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="px-6 py-4 bg-white border-t border-gray-50 flex items-center gap-3 overflow-x-auto no-scrollbar">
        {quickActions.map((action, i) => (
          <button
            key={i}
            onClick={() => setInput(action.label)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-blue-50 hover:text-blue-600 text-gray-600 rounded-xl text-xs font-bold transition-all whitespace-nowrap border border-gray-100"
          >
            <action.icon className="w-3.5 h-3.5" />
            {action.label}
          </button>
        ))}
      </div>

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="p-6 bg-white border-t border-gray-50">
        <div className="relative flex items-center gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez votre question ici..."
            className="flex-1 pl-6 pr-14 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="absolute right-2 p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all disabled:opacity-50 shadow-lg shadow-blue-100"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
