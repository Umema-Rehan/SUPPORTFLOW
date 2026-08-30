import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { CustomerPortal } from './components/CustomerPortal';
import { AgentDashboard } from './components/AgentDashboard';
import { SupervisorAnalytics } from './components/SupervisorAnalytics';
import { AITriageModal } from './components/AITriageModal';
import { InteractiveTour } from './components/InteractiveTour';
import { AIAssistantCopilot } from './components/AIAssistantCopilot';
import { api } from './services/api';
import { getSocket } from './services/socket';
import type { Ticket, TicketCategory, TicketPriority } from './types';
import {
  Sparkles,
  LifeBuoy,
  Users,
  LayoutDashboard,
  BarChart3,
  Bot,
  Compass,
  CheckCircle2,
  AlertCircle,
  MessageSquareCode,
} from 'lucide-react';

function SupportFlowApp() {
  const { currentUser, isLoading: isAuthLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'customer' | 'agent' | 'analytics' | 'tour'>('customer');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState<boolean>(true);
  const [triageModalTicket, setTriageModalTicket] = useState<Ticket | null>(null);
  const [isTourOpen, setIsTourOpen] = useState<boolean>(false);
  const [isAICopilotOpen, setIsAICopilotOpen] = useState<boolean>(false);

  // Synchronize default tab with role when user switches persona
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'customer') {
        setActiveTab('customer');
      } else if (currentUser.role === 'agent') {
        setActiveTab('agent');
      } else if (currentUser.role === 'admin') {
        setActiveTab('analytics');
      }
    }
  }, [currentUser?.id, currentUser?.role]);

  // Load Tickets
  const fetchTickets = useCallback(async () => {
    try {
      const list = await api.getTickets();
      setTickets(list);
    } catch (err) {
      console.error('Failed to fetch tickets:', err);
    } finally {
      setIsLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets, currentUser?.id]);

  // Socket.IO Real-time listeners
  useEffect(() => {
    const socket = getSocket();

    const handleTicketCreated = (newTicket: Ticket) => {
      setTickets((prev) => [newTicket, ...prev.filter((t) => t.id !== newTicket.id)]);
    };

    const handleTicketUpdated = (updatedTicket: Ticket) => {
      setTickets((prev) =>
        prev.map((t) => (t.id === updatedTicket.id ? updatedTicket : t))
      );
      if (triageModalTicket?.id === updatedTicket.id) {
        setTriageModalTicket(updatedTicket);
      }
    };

    const handleDemoReset = () => {
      fetchTickets();
    };

    socket.on('ticket:created', handleTicketCreated);
    socket.on('ticket:updated', handleTicketUpdated);
    socket.on('demo:reset', handleDemoReset);

    return () => {
      socket.off('ticket:created', handleTicketCreated);
      socket.off('ticket:updated', handleTicketUpdated);
      socket.off('demo:reset', handleDemoReset);
    };
  }, [fetchTickets, triageModalTicket?.id]);

  const handleTicketCreatedLocal = (newTicket: Ticket) => {
    setTickets((prev) => [newTicket, ...prev.filter((t) => t.id !== newTicket.id)]);
  };

  const handleTicketUpdatedLocal = (updatedTicket: Ticket) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === updatedTicket.id ? updatedTicket : t))
    );
  };

  // Handle Human-in-the-Loop AI Triage Confirmation
  const handleConfirmTriage = async (
    action: 'accept' | 'edit',
    data?: {
      finalCategory: TicketCategory;
      finalPriority: TicketPriority;
      finalSummary: string;
      assignToSelf: boolean;
    }
  ) => {
    if (!triageModalTicket) return;

    try {
      const updated = await api.reviewAITriage(triageModalTicket.id, {
        action,
        finalCategory: data?.finalCategory,
        finalPriority: data?.finalPriority,
        finalSummary: data?.finalSummary,
        assignToSelf: data?.assignToSelf,
      });

      handleTicketUpdatedLocal(updated);
      setTriageModalTicket(null);
    } catch (err: any) {
      alert(err.message || 'Failed to review triage');
    }
  };

  const pendingTriageCount = tickets.filter(
    (t) => t.aiTriage && t.aiTriage.status === 'pending_review'
  ).length;

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold tracking-wide text-indigo-300">
            Initializing SupportFlow Environment...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Navbar with live socket pulse, user switcher, and notification drawer */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingTriageCount={pendingTriageCount}
        onOpenTour={() => setIsTourOpen(true)}
        onRefreshData={fetchTickets}
        onOpenAICopilot={() => setIsAICopilotOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'customer' && (
          <CustomerPortal
            tickets={tickets}
            onTicketCreated={handleTicketCreatedLocal}
            onTicketUpdated={handleTicketUpdatedLocal}
            onOpenTriageModal={(t) => setTriageModalTicket(t)}
          />
        )}

        {activeTab === 'agent' && (
          <AgentDashboard
            tickets={tickets}
            onTicketUpdated={handleTicketUpdatedLocal}
            onOpenTriageModal={(t) => setTriageModalTicket(t)}
          />
        )}

        {activeTab === 'analytics' && (
          <SupervisorAnalytics tickets={tickets} onRefresh={fetchTickets} />
        )}
      </main>

      {/* Footer Info Strip */}
      <footer className="border-t border-slate-200 bg-white py-3 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-700">SupportFlow AI 2.0</span>
            <span>•</span>
            <span>Customer ➔ AI Triage ➔ Agent Review ➔ Live Chat ➔ Resolved</span>
          </div>
          <div className="flex items-center space-x-3 text-slate-400">
            <span className="flex items-center text-indigo-600 font-medium">
              <Bot className="w-3.5 h-3.5 mr-1" />
              Gemini 3.7 Flash Engine
            </span>
            <span>•</span>
            <span>Real-Time WebSocket / Socket.IO</span>
          </div>
        </div>
      </footer>

      {/* Floating AI Assistant Copilot Launcher */}
      <button
        id="btn-floating-ai-copilot"
        onClick={() => setIsAICopilotOpen(!isAICopilotOpen)}
        className="fixed bottom-5 right-5 z-40 px-4 py-2.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-xl shadow-indigo-500/30 flex items-center space-x-2 transition-all transform hover:scale-105"
        title="Open SupportFlow AI Assistant"
      >
        <Bot className="w-5 h-5 text-white" />
        <span className="text-xs font-bold hidden sm:inline">AI Support Assistant</span>
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
      </button>

      {/* AI Assistant Floating Copilot Window */}
      <AIAssistantCopilot
        isOpen={isAICopilotOpen}
        onClose={() => setIsAICopilotOpen(false)}
        currentTicket={triageModalTicket || tickets[0] || null}
      />

      {/* AI Triage Review Modal */}
      {triageModalTicket && (
        <AITriageModal
          ticket={triageModalTicket}
          isOpen={Boolean(triageModalTicket)}
          onClose={() => setTriageModalTicket(null)}
          onConfirm={handleConfirmTriage}
        />
      )}

      {/* Interactive Hackathon Evaluation Tour Modal */}
      <InteractiveTour
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onSelectTicket={(ticketId) => {
          fetchTickets();
        }}
        setActiveTab={setActiveTab}
        onRefreshData={fetchTickets}
        onOpenTriageModal={(t) => setTriageModalTicket(t)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SupportFlowApp />
    </AuthProvider>
  );
}
