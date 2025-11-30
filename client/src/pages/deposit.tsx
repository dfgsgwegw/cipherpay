import { useState, useEffect } from "react";
import { useContractDeposit, useContractBalance } from "@/lib/use-contract";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Shield, ArrowRight, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useAccount, useBalance, useChainId, useSwitchChain } from 'wagmi';
import { sepolia } from 'viem/chains';

const formSchema = z.object({
  amount: z.coerce.number().min(0.0001, "Amount must be greater than 0"),
});

export default function Deposit() {
  const { deposit, isPending, isSuccess } = useContractDeposit();
  const { refetch: refetchBalance } = useContractBalance();
  const { address, isConnected } = useAccount();
  const { data: balance } = useBalance({ address });
  const publicBalance = balance ? parseFloat(balance.formatted) : 0;
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const isCorrectNetwork = chainId === sepolia.id;

  const { toast } = useToast();
  const [step, setStep] = useState<'input' | 'encrypting' | 'confirming' | 'success'>('input');

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: 0,
    },
  });

  useEffect(() => {
    if (isPending && step === 'input') {
      setStep('encrypting');
      setTimeout(() => setStep('confirming'), 1500);
    }
  }, [isPending, step]);

  useEffect(() => {
    if (isSuccess && step !== 'success') {
      setStep('success');
      toast({
        title: "Deposit Successful",
        description: `Your ETH has been deposited to the private pool`,
      });
      refetchBalance();
      
      setTimeout(() => {
        setStep('input');
        form.reset();
      }, 3000);
    }
  }, [isSuccess]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (values.amount > publicBalance) {
      form.setError("amount", { message: "Insufficient public balance" });
      return;
    }

    try {
      await deposit(values.amount);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Deposit failed. Please try again.",
        variant: "destructive",
      });
      setStep('input');
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold font-display">Deposit to Privacy Pool</h1>
        <p className="text-muted-foreground mt-1">
          Convert public ETH into encrypted eETH. This is a public transaction that funds your private balance.
        </p>
      </header>

      {isConnected && !isCorrectNetwork && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start gap-3" data-testid="network-warning">
          <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-yellow-500">Wrong Network</h3>
            <p className="text-sm text-yellow-500/80 mt-1">
              Please switch to Sepolia testnet in MetaMask to make deposits.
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

      <Card className="bg-card/50 backdrop-blur border-white/10 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-20" />
        
        <CardHeader>
          <CardTitle>Shield Assets</CardTitle>
          <CardDescription>Enter amount to deposit into the fhEVM contract.</CardDescription>
        </CardHeader>
        
        <CardContent>
          <AnimatePresence mode="wait">
            {step === 'input' && (
              <motion.div 
                key="input"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount (ETH)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input 
                                placeholder="0.00" 
                                {...field} 
                                className="font-mono text-lg pl-4 pr-12 h-14 bg-black/20 border-white/10 focus:border-primary/50 focus:ring-primary/20" 
                                autoComplete="off"
                              />
                              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-sm">
                                ETH
                              </div>
                            </div>
                          </FormControl>
                          <FormDescription className="text-xs">
                            Available: {publicBalance.toFixed(4)} ETH
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      className="w-full h-12 text-md font-display tracking-wide" 
                      disabled={isPending || !isCorrectNetwork}
                      data-testid="button-deposit"
                    >
                      {!isCorrectNetwork ? 'Switch to Sepolia First' : 'Encrypt & Deposit'}
                      <Shield className="w-4 h-4 ml-2" />
                    </Button>
                  </form>
                </Form>
              </motion.div>
            )}

            {(step === 'encrypting' || step === 'confirming') && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.1 }}
                className="flex flex-col items-center justify-center py-12 space-y-6"
              >
                <div className="relative w-24 h-24">
                  <div className="absolute inset-0 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                  <div className="absolute inset-4 rounded-full border-4 border-secondary/20 border-b-secondary animate-spin duration-[3s]" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Shield className="w-8 h-8 text-primary animate-pulse" />
                  </div>
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-xl font-display font-bold">
                    {step === 'encrypting' ? 'Generating Encrypted Types...' : 'Submitting to Chain...'}
                  </h3>
                  <p className="text-muted-foreground text-sm max-w-[250px] mx-auto">
                    {step === 'encrypting' 
                      ? 'Creating homomorphic ciphertext (euint64) locally.' 
                      : 'Waiting for block confirmation.'}
                  </p>
                  <div className="font-mono text-xs text-primary/50 mt-4">
                    {step === 'encrypting' ? '0x7f...3a2b' : 'TxHash: 0x99...12cd'}
                  </div>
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
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 shadow-[0_0_30px_rgba(0,255,157,0.2)]">
                  <CheckCircle2 className="w-12 h-12 text-primary" />
                </div>
                <div className="text-center">
                  <h3 className="text-2xl font-display font-bold text-primary">Shielded!</h3>
                  <p className="text-muted-foreground mt-2">Your funds are now encrypted on-chain.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
}
