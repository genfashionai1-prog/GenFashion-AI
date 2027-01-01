import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateLead } from "@/hooks/use-leads";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Loader2 } from "lucide-react";

interface WaitlistDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WaitlistDialog({ open, onOpenChange }: WaitlistDialogProps) {
  const [email, setEmail] = useState("");
  const { mutate: submitLead, isPending } = useCreateLead();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    submitLead({ email }, {
      onSuccess: () => {
        toast({
          title: "You're on the list! 🎉",
          description: "We'll notify you as soon as your style test is ready.",
        });
        setEmail("");
        onOpenChange(false);
      },
      onError: (error) => {
        toast({
          variant: "destructive",
          title: "Uh oh",
          description: error.message,
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] border-border/60 bg-background text-foreground shadow-2xl shadow-purple-900/20">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl font-bold">
            <Sparkles className="h-5 w-5 text-purple-400" />
            Discover Your Style
          </DialogTitle>
          <DialogDescription className="mt-2 text-base text-muted-foreground">
            Enter your email to get early access to the GenFashionAI style test. Free and instant results.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <Input
              type="email"
              placeholder="Enter your email address..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isPending}
              required
              className="h-12 rounded-xl border-border/60 bg-background/80 text-foreground placeholder:text-muted-foreground focus-visible:border-purple-500 focus-visible:ring-purple-500"
            />
          </div>
          <Button 
            type="submit" 
            disabled={isPending}
            className="h-12 w-full rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-base font-semibold text-white shadow-[0_0_20px_rgba(147,51,234,0.3)] transition-all duration-300 hover:from-purple-500 hover:to-indigo-500 hover:shadow-[0_0_30px_rgba(147,51,234,0.5)]"
          >
            {isPending ? (
              <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processing...</>
            ) : (
              "Join the Waitlist"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
