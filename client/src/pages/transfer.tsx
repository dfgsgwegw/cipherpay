import { useState, useEffect } from "react";
import { useContractTransfer, useContractBalance, useEncryptedTransfer } from "@/lib/use-contract";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRightLeft, User, Lock, Server, Check, Shield, Zap, AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

const formSchema = z.object({
  recipient: z.string().min(42, "Invalid address").max(42, "Invalid address").regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address"),
  amount: z.coerce.number().min(0.0001, "Amount must be greater than 0"),
});

export default function Transfer() {
  const { balance: privateBalance, refetch: refetchBalance } = useContractBalance();
  const { transfer, isPending: isSimplePending, isSuccess: isSimpleSuccess } = useContractTransfer();
  const { 
    transferEncrypted, 
    isPending: isEncryptedPending, 
    isSuccess: isEncryptedSuccess,
    fhevmReady,
    fhevmLoading,
    fhevmError,
    isInitialized 
  } = useEncryptedTransfer();
  
  const { toast } = useToast();
  const [step, setStep] = useState<'input' | 'processing' | 'success'>('input');
  const [logs, setLogs] = useState<string[]>([]);
  const [useEncryptedMode, setUseEncryptedMode] = useState(true);

  const isPending = useEncryptedMode ? isEncryptedPending : isSimplePending;
  const isSuccess = useEncryptedMode ? isEncryptedSuccess : isSimpleSuccess;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      recipient: "",
      amount: 0,
    },
  });

  const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

  useEffect(() => {
    if (isPending && step === 'input') {
      setStep('processing');
      setLogs([]);
      
      const logSequence = async () => {
        if (useEncryptedMode) {
          addLog("Initializing Zama fhEVM SDK...");
          await new Promise(r => setTimeout(r, 600));
          
          addLog("Loading TFHE encryption parameters...");
          await new Promise(r => setTimeout(r, 800));
          
          addLog("Encrypting amount with FHE (euint64)...");
          await new Promise(r => setTimeout(r, 1000));
          
          addLog("Generating zero-knowledge input proof...");
          await new Promise(r => setTimeout(r, 1200));
          
          addLog("Packaging encrypted payload...");
          await new Promise(r => setTimeout(r, 500));
          
          addLog("Broadcasting to Sepolia via Zama Coprocessor...");
        } else {
          addLog("Preparing simple transfer...");
          await new Promise(r => setTimeout(r, 500));
          
          addLog("Encoding transaction data...");
          await new Promise(r => setTimeout(r, 500));
          
          addLog("Broadcasting transaction...");
        }
      };
      
      logSequence();
    }
  }, [isPending, step, useEncryptedMode]);

  useEffect(() => {
    if (isSuccess && step !== 'success') {
      setStep('success');
      toast({
        title: "Transfer Successful",
        description: useEncryptedMode 
          ? "Encrypted transfer complete! Amount was never revealed on-chain."
          : "Funds transferred to recipient's CipherPay balance.",
      });
      refetchBalance();
    }
  }, [isSuccess, step, useEncryptedMode]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (values.amount > privateBalance) {
      form.setError("amount", { message: "Insufficient encrypted balance" });
      return;
    }

    try {
      if (useEncryptedMode) {
        await transferEncrypted(values.recipient, values.amount);
      } else {
        await transfer(values.recipient, values.amount);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Transfer failed.",
        variant: "destructive",
      });
      setStep('input');
      setLogs([]);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-bold font-display">Private Transfer</h1>
          <p className="text-muted-foreground mt-1">
            Transfer funds to another CipherPay user. Recipient must connect to CipherPay and withdraw to receive ETH in their wallet.
          </p>
        </header>

        <Card className="bg-card/50 backdrop-blur border-white/10">
          <CardHeader>
            <CardTitle>Transaction Details</CardTitle>
            <CardDescription>
              Encrypted Balance: <span className="text-primary font-mono">{privateBalance.toFixed(4)} eETH</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6 p-4 rounded-lg bg-black/20 border border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {useEncryptedMode ? (
                    <Shield className="w-5 h-5 text-primary" />
                  ) : (
                    <Zap className="w-5 h-5 text-yellow-500" />
                  )}
                  <div>
                    <Label htmlFor="encryption-mode" className="text-sm font-medium">
                      {useEncryptedMode ? "Full FHE Encryption" : "Simple Transfer"}
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {useEncryptedMode 
                        ? "Amount encrypted via Zama fhEVM (most private)" 
                        : "Faster but amount visible on-chain"}
                    </p>
                  </div>
                </div>
                <Switch
                  id="encryption-mode"
                  checked={useEncryptedMode}
                  onCheckedChange={setUseEncryptedMode}
                  data-testid="switch-encryption-mode"
                />
              </div>
              
              {useEncryptedMode && !fhevmReady && !fhevmLoading && !fhevmError && (
                <div className="mt-3 flex items-center gap-2 text-yellow-500 text-xs">
                  <AlertCircle className="w-4 h-4" />
                  <span>Connect wallet and wait for fhEVM to initialize</span>
                </div>
              )}
              
              {useEncryptedMode && fhevmError && (
                <div className="mt-3 flex items-center gap-2 text-red-500 text-xs">
                  <AlertCircle className="w-4 h-4" />
                  <span>fhEVM Error: {fhevmError.message}</span>
                </div>
              )}
              
              {useEncryptedMode && !isInitialized && !fhevmLoading && (
                <div className="mt-2 text-xs text-muted-foreground">
                  Note: Full FHE encryption requires the Zama coprocessor. If initialization fails, use Simple Transfer mode.
                </div>
              )}
              
              {useEncryptedMode && fhevmLoading && (
                <div className="mt-3 flex items-center gap-2 text-primary text-xs">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Initializing Zama fhEVM SDK...</span>
                </div>
              )}
              
              {useEncryptedMode && fhevmReady && (
                <div className="mt-3 flex items-center gap-2 text-green-500 text-xs">
                  <Check className="w-4 h-4" />
                  <span>fhEVM ready - transfers will be fully encrypted</span>
                </div>
              )}
            </div>

            <AnimatePresence mode="wait">
              {step === 'input' ? (
                <motion.div 
                  key="form"
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                >
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <FormField
                        control={form.control}
                        name="recipient"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Recipient Address</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input 
                                  placeholder="0x..." 
                                  {...field} 
                                  className="font-mono bg-black/20 border-white/10 pl-10"
                                  data-testid="input-recipient"
                                />
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="amount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Amount (eETH)</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input 
                                  placeholder="0.00" 
                                  {...field} 
                                  className="font-mono text-lg bg-black/20 border-white/10 pl-4 pr-12" 
                                  autoComplete="off"
                                  data-testid="input-amount"
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground font-mono text-sm">
                                  eETH
                                </div>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button 
                        type="submit" 
                        className="w-full h-12 text-md font-display tracking-wide bg-secondary hover:bg-secondary/80 text-white"
                        disabled={useEncryptedMode && !fhevmReady}
                        data-testid="button-transfer"
                      >
                        {useEncryptedMode ? (
                          <>
                            <Lock className="w-4 h-4 mr-2" />
                            Encrypt & Send (FHE)
                          </>
                        ) : (
                          <>
                            <ArrowRightLeft className="w-4 h-4 mr-2" />
                            Send Transfer
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                </motion.div>
              ) : (
                <motion.div
                  key="success-message"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center justify-center py-8 space-y-4"
                >
                  {step === 'success' ? (
                    <>
                      <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center border border-green-500/50">
                        <Check className="w-8 h-8 text-green-500" />
                      </div>
                      <div className="text-center">
                        <h3 className="text-xl font-bold">Transfer Complete</h3>
                        <p className="text-sm text-muted-foreground mt-2 max-w-[280px]">
                          {useEncryptedMode 
                            ? "Encrypted transfer successful! The amount was never revealed on the blockchain."
                            : "Funds are now in the recipient's CipherPay balance. They need to connect their wallet and withdraw to receive ETH."}
                        </p>
                        <Button variant="outline" size="sm" className="mt-4" onClick={() => {
                          setStep('input');
                          form.reset();
                          setLogs([]);
                        }} data-testid="button-send-another">
                          Send Another
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
                      <div className="text-primary font-mono text-sm">
                        {useEncryptedMode ? "Processing FHE Encrypted Payload..." : "Processing Transaction..."}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>

      <div className="relative mt-12 lg:mt-0">
        <div className="absolute -inset-0.5 bg-gradient-to-b from-primary/30 to-secondary/30 rounded-xl blur opacity-30" />
        <Card className="bg-black/80 backdrop-blur border-white/10 h-full min-h-[500px] flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-mono uppercase tracking-wider text-muted-foreground">
              <Server className="w-4 h-4" />
              {useEncryptedMode ? "Zama fhEVM Coprocessor" : "Transaction Log"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 font-mono text-xs space-y-2 overflow-hidden relative">
            {logs.length === 0 && step !== 'success' && (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/30 select-none pointer-events-none">
                <div className="text-center space-y-4">
                  <div className="grid grid-cols-8 gap-1 opacity-20">
                    {Array.from({length: 64}).map((_, i) => (
                      <div key={i} className="w-2 h-2 bg-primary rounded-full animate-pulse" style={{ animationDelay: `${Math.random() * 2}s` }} />
                    ))}
                  </div>
                  <p>{useEncryptedMode ? "Waiting for encrypted payload..." : "Waiting for transaction..."}</p>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              {logs.map((log, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-2 text-green-400/80 border-l-2 border-green-500/30 pl-2 py-1"
                >
                  <span className="opacity-50">[{new Date().toLocaleTimeString()}]</span>
                  <span>{log}</span>
                </motion.div>
              ))}
            </div>
            
            {step === 'success' && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }}
                className="mt-4 p-4 rounded bg-white/5 border border-white/10 space-y-2"
              >
                <div className="text-muted-foreground">Transaction Type:</div>
                <div className={useEncryptedMode ? "text-primary" : "text-yellow-500"}>
                  {useEncryptedMode ? "FHE Encrypted Transfer (Zama fhEVM)" : "Simple Transfer"}
                </div>
                <div className="text-muted-foreground mt-2">State Update:</div>
                {useEncryptedMode ? (
                  <>
                    <div className="text-secondary break-all">FHE.fromExternal(encryptedAmount, inputProof)</div>
                    <div className="text-secondary break-all">balances[from] = FHE.sub(bal, encAmount)</div>
                    <div className="text-secondary break-all">balances[to] = FHE.add(bal, encAmount)</div>
                  </>
                ) : (
                  <>
                    <div className="text-secondary break-all">cleartextDeposits[from] -= amount</div>
                    <div className="text-secondary break-all">cleartextDeposits[to] += amount</div>
                  </>
                )}
              </motion.div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
