import React from "react";
import { Link, useLocation } from "wouter";
import { Shield, Lock, ArrowRightLeft, LayoutDashboard, Wallet, LogOut, Network, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toaster";
import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { sepolia } from 'viem/chains';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { address, isConnected, chain } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/" },
    { icon: Lock, label: "Deposit (Shield)", href: "/deposit" },
    { icon: ArrowRightLeft, label: "Private Transfer", href: "/transfer" },
    { icon: Unlock, label: "Withdraw (Unshield)", href: "/withdraw" },
  ];

  const handleConnect = () => {
    connect({ connector: injected() });
  };

  const isSepolia = chainId === sepolia.id;

  return (
    <div className="min-h-screen bg-background text-foreground flex font-sans selection:bg-primary selection:text-primary-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 bg-card/30 backdrop-blur-xl hidden md:flex flex-col fixed h-full z-10">
        <div className="p-6 border-b border-white/5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary border border-primary/30">
            <Shield className="w-5 h-5" />
          </div>
          <span className="text-xl font-display font-bold tracking-tight">CipherPay</span>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 cursor-pointer group
                    ${isActive 
                      ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_15px_rgba(0,255,157,0.1)]" 
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"}
                  `}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`} />
                  <span className="font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5">
          {isConnected ? (
            <div className="space-y-2">
              <div className="p-4 rounded-lg bg-white/5 border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-mono">
                  {isSepolia ? (
                    <>
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-green-500">Sepolia</span>
                    </>
                  ) : (
                    <>
                      <div className="w-2 h-2 rounded-full bg-yellow-500" />
                      <span className="text-yellow-500">Wrong Network</span>
                    </>
                  )}
                </div>
                <div className="font-mono text-sm truncate" title={address}>{address}</div>
              </div>
              
              {!isSepolia && (
                <Button 
                  onClick={() => switchChain({ chainId: sepolia.id })} 
                  variant="destructive" 
                  className="w-full text-xs h-8 mb-2"
                >
                  <Network className="w-3 h-3 mr-2" /> Switch to Sepolia
                </Button>
              )}

              <Button onClick={() => disconnect()} variant="ghost" className="w-full text-xs h-8 text-muted-foreground hover:text-destructive">
                <LogOut className="w-3 h-3 mr-2" /> Disconnect
              </Button>
            </div>
          ) : (
            <Button onClick={handleConnect} className="w-full gap-2 font-display tracking-wide" variant="outline">
              <Wallet className="w-4 h-4" />
              Connect Wallet
            </Button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 relative overflow-x-hidden">
        {/* Background Gradients */}
        <div className="fixed inset-0 z-[-1] pointer-events-none">
          <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] mix-blend-screen opacity-50" />
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-secondary/5 rounded-full blur-[120px] mix-blend-screen opacity-50" />
        </div>

        <div className="p-8 max-w-6xl mx-auto pt-12 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>
      
      <Toaster />
    </div>
  );
}
