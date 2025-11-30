import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { WagmiProvider } from 'wagmi';
import { config } from './lib/wagmi';
import Layout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Deposit from "@/pages/deposit";
import Transfer from "@/pages/transfer";
import Withdraw from "@/pages/withdraw";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/deposit" component={Deposit} />
        <Route path="/transfer" component={Transfer} />
        <Route path="/withdraw" component={Withdraw} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <Router />
        <Toaster />
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
