import { useState, useEffect } from "react";
import { useContractWithdraw, useContractBalance, useWithdrawPending } from "@/lib/use-contract";
import { Unlock, ArrowDown, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useAccount, useBalance, useChainId, useSwitchChain } from 'wagmi';
import { sepolia } from 'viem/chains';

export default function Withdraw() {
  const { requestWithdraw, selfWithdraw, isPending, isSuccess, hash, reset } = useContractWithdraw();
  const { balance: privateBalance, refetch: refetchBalance } = useContractBalance();
  const { isPending: withdrawPending, refetch: refetchPending } = useWithdrawPending();
  const { address, isConnected } = useAccount();
  const { data: walletBalance } = useBalance({ address });
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const isCorrectNetwork = chainId === sepolia.id;

  const { toast } = useToast();
  const [step, setStep] = useState<'input' | 'processing' | 'success'>('input');
  const [withdrawStep, setWithdrawStep] = useState<'request' | 'execute'>('request');

  useEffect(() => {
    if (isPending && step === 'input') {
      setStep('processing');
    }
  }, [isPending, step]);

  useEffect(() => {
    if (isSuccess && step !== 'success') {
      if (withdrawStep === 'request') {
        toast({
          title: "Withdrawal Requested",
          description: "Now execute the withdrawal to receive your ETH",
        });
        refetchPending();
        setWithdrawStep('execute');
        setStep('input');
        reset();
      } else {
        setStep('success');
        toast({
          title: "Withdrawal Complete!",
          description: "Your ETH has been sent to your wallet",
        });
        refetchBalance();
        refetchPending();
        
        setTimeout(() => {
          setStep('input');
          setWithdrawStep('request');
          reset();
        }, 3000);
      }
    }
  }, [isSuccess, step, withdrawStep]);

  async function handleRequestWithdraw() {
    try {
      await requestWithdraw();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Request failed. Please try again.",
        variant: "destructive",
      });
      setStep('input');
    }
  }

  async function handleExecuteWithdraw() {
    try {
      await selfWithdraw();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Withdrawal failed. Please try again.",
        variant: "destructive",
      });
      setStep('input');
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold font-display">Withdraw to Wallet</h1>
        <p className="text-muted-foreground mt-1">
          Request and execute withdrawal of your encrypted balance to receive ETH.
        </p>
      </header>

      {isConnected && !isCorrectNetwork && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start gap-3" data-testid="network-warning">
          <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-yellow-500">Wrong Network</h3>
            <p className="text-sm text-yellow-500/80 mt-1">
              Please switch to Sepolia testnet in MetaMask to withdraw.
            </p>
            <Button 
              onClick={() => switchChain({ chainId: sepolia.id })} 
              variant="outline"
              size="sm"
              className="mt-3 border-yellow-500/50 text-yellow-500 hover:bg-yellow-500/10"
              data-testid="button-switch-network"
            >
              Switch to Sepolia
            </Button>
          </div>
        </div>
      )}

      {withdrawPending && (
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 flex items-start gap-3" data-testid="withdraw-pending">
          <Clock className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-primary">Withdrawal Ready</h3>
            <p className="text-sm text-primary/80 mt-1">
              Your withdrawal has been requested. Click "Execute Withdrawal" to complete and receive your ETH.
            </p>
          </div>
        </div>
      )}

      <Card className="bg-card/50 backdrop-blur border-white/10 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-secondary to-transparent opacity-20" />
        
        <CardHeader>
          <CardTitle>Unshield Assets</CardTitle>
          <CardDescription>
            Encrypted Balance: <span className="text-primary font-mono">{privateBalance.toFixed(4)} eETH</span>
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <AnimatePresence mode="wait">
            {step === 'input' && (
              <motion.div 
                key="input"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div className="bg-black/20 rounded-lg p-4 border border-white/5">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground text-sm">You will receive</span>
                    <span className="font-mono text-lg text-primary">{privateBalance.toFixed(4)} ETH</span>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
                    <span className="text-muted-foreground text-sm">Current wallet balance</span>
                    <span className="font-mono text-sm">{walletBalance ? parseFloat(walletBalance.formatted).toFixed(4) : '0.0000'} ETH</span>
                  </div>
                </div>
                
                {!withdrawPending ? (
                  <>
                    <div className="text-xs text-muted-foreground bg-blue-500/5 rounded-lg p-3 border border-blue-500/20">
                      <strong className="text-blue-400">Step 1:</strong> Request withdrawal to mark your encrypted balance for decryption.
                    </div>
                    
                    <Button 
                      onClick={handleRequestWithdraw}
                      className="w-full h-12 text-md font-display tracking-wide" 
                      disabled={isPending || !isCorrectNetwork || privateBalance === 0}
                      data-testid="button-request-withdraw"
                    >
                      {!isCorrectNetwork ? 'Switch to Sepolia First' : 
                       privateBalance === 0 ? 'No Balance to Withdraw' : 
                       'Step 1: Request Withdrawal'}
                      <Unlock className="w-4 h-4 ml-2" />
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="text-xs text-muted-foreground bg-green-500/5 rounded-lg p-3 border border-green-500/20">
                      <strong className="text-green-400">Step 2:</strong> Execute withdrawal to receive your ETH. This will transfer your balance to your wallet.
                    </div>
                    
                    <Button 
                      onClick={handleExecuteWithdraw}
                      className="w-full h-12 text-md font-display tracking-wide bg-secondary hover:bg-secondary/80" 
                      disabled={isPending || !isCorrectNetwork}
                      data-testid="button-execute-withdraw"
                    >
                      Step 2: Execute Withdrawal
                      <ArrowDown className="w-4 h-4 ml-2" />
                    </Button>
                  </>
                )}
              </motion.div>
            )}

            {step === 'processing' && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                className="flex flex-col items-center justify-center py-12 space-y-6"
              >
                <div className="relative w-24 h-24">
                  <div className="absolute inset-0 rounded-full border-4 border-secondary/20 border-t-secondary animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <ArrowDown className="w-8 h-8 text-secondary animate-bounce" />
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-xl font-display font-bold">
                    {withdrawStep === 'request' ? 'Requesting Withdrawal...' : 'Executing Withdrawal...'}
                  </h3>
                  <p className="text-muted-foreground text-sm max-w-[250px] mx-auto">
                    {withdrawStep === 'request' 
                      ? 'Marking your balance for decryption.' 
                      : 'Transferring ETH to your wallet.'}
                  </p>
                  {hash && (
                    <p className="font-mono text-xs text-primary/50 mt-2">
                      Tx: {hash.slice(0, 10)}...{hash.slice(-8)}
                    </p>
                  )}
                </div>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-12 space-y-6"
              >
                <div className="w-24 h-24 rounded-full bg-secondary/10 flex items-center justify-center border border-secondary/20 shadow-[0_0_30px_rgba(139,92,246,0.2)]">
                  <CheckCircle2 className="w-12 h-12 text-secondary" />
                </div>
                <div className="text-center">
                  <h3 className="text-2xl font-display font-bold text-secondary">Withdrawn!</h3>
                  <p className="text-muted-foreground mt-2">
                    Your ETH has been sent to your wallet.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
}
