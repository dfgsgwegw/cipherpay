import { useState } from "react";
import { useContractBalance } from "@/lib/use-contract";
import { Eye, EyeOff, TrendingUp, ArrowDownLeft, ArrowUpRight, Activity, Lock, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { motion } from "framer-motion";
import heroImage from "@assets/generated_images/abstract_3d_glass_shield_with_data_streams.png";
import { useAccount, useConnect, useBalance } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { CIPHER_PAY_ADDRESS } from "@/lib/contract";

export default function Dashboard() {
  const { balance: privateBalance } = useContractBalance();
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { data: balance } = useBalance({ address });
  
  const [showPrivate, setShowPrivate] = useState(false);
  
  const publicBalance = balance ? parseFloat(balance.formatted) : 0;
  const isContractMissing = CIPHER_PAY_ADDRESS === "0x0000000000000000000000000000000000000000";

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-8">
        <div className="relative w-64 h-64">
            <img 
              src={heroImage} 
              alt="Privacy Shield" 
              className="w-full h-full object-contain opacity-80 drop-shadow-[0_0_30px_rgba(0,255,157,0.3)]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        </div>
        <div className="space-y-4 max-w-md">
          <h1 className="text-4xl font-bold font-display tracking-tighter">
            Privacy by Default.
            <br />
            <span className="text-primary">Verifiable by Math.</span>
          </h1>
          <p className="text-muted-foreground text-lg">
            Operate value inside an encrypted on-chain ledger. 
            Balances and transfers are computed homomorphically.
          </p>
          <Button size="lg" onClick={() => connect({ connector: injected() })} className="gap-2 text-md h-12 px-8 mt-4">
            Connect Wallet to Begin
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold font-display">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your encrypted assets</p>
        </div>
      </header>

      {isContractMissing && (
        <Alert variant="destructive" className="border-yellow-500/50 bg-yellow-500/10 text-yellow-200">
          <AlertTriangle className="h-4 w-4 text-yellow-500" />
          <AlertTitle>Contract Not Connected</AlertTitle>
          <AlertDescription>
            The application is in Mock Mode. To enable real fhEVM transactions on Sepolia, 
            please deploy the contract and set <code>VITE_CIPHER_PAY_ADDRESS</code> in your secrets.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Public Balance Card */}
        <Card className="bg-card/40 backdrop-blur border-white/5 overflow-hidden group relative">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Public Balance (L1)</CardTitle>
            <Activity className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-mono font-bold tracking-tighter">{publicBalance.toFixed(4)} ETH</div>
            <p className="text-xs text-muted-foreground mt-2">Visible on block explorer</p>
          </CardContent>
        </Card>

        {/* Private Balance Card */}
        <Card className="bg-card/40 backdrop-blur border-primary/20 overflow-hidden relative group">
          <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/20 blur-[50px]" />
          
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-primary uppercase tracking-wider flex items-center gap-2">
              <Lock className="w-3 h-3" /> Private Balance (fhEVM)
            </CardTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10"
              onClick={() => setShowPrivate(!showPrivate)}
            >
              {showPrivate ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-mono font-bold tracking-tighter text-primary drop-shadow-[0_0_10px_rgba(0,255,157,0.3)]">
              {showPrivate ? (
                <motion.span initial={{ opacity: 0, filter: "blur(10px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}>
                  {privateBalance.toFixed(4)} eETH
                </motion.span>
              ) : (
                <span className="text-primary/50 tracking-widest">****.****</span>
              )}
            </div>
            <p className="text-xs text-primary/70 mt-2">
              {showPrivate ? "Decrypted via local key" : "Encrypted on-chain (euint64)"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-display font-semibold">Recent Activity</h2>
        <Card className="bg-card/30 border-white/5">
          <CardContent className="p-0">
            <div className="p-8 text-center text-muted-foreground">
              <Lock className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>Transaction history is encrypted on-chain.</p>
              <p className="text-xs mt-2">Check your wallet or block explorer for details.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
