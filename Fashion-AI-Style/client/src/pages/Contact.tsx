import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const insertContactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
  subject: z.string().min(1, "Subject is required"),
  message: z.string().min(1, "Message is required"),
});

type InsertContact = z.infer<typeof insertContactSchema>;
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Mail, MessageSquare, User, Tag, Send, Instagram, Youtube, HelpCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SiTiktok } from "react-icons/si";
import { useTranslation } from "@/hooks/useTranslation";

export default function Contact() {
  const { toast } = useToast();
  const form = useForm<InsertContact>({
    resolver: zodResolver(insertContactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  const onSubmit = async (data: InsertContact) => {
    try {
      await apiRequest("POST", "/api/contacts", data);
      toast({
        title: "Message Sent",
        description: "We've received your message and will get back to you soon!",
      });
      form.reset();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send message. Please try again later.",
      });
    }
  };

  const t = useTranslation();

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="min-h-screen bg-background text-foreground selection:bg-purple-500/30">
      <section className="relative py-24 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 via-transparent to-transparent opacity-50 pointer-events-none" />
        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6"
          >
            {t.contact.title}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mx-auto max-w-2xl text-xl text-muted-foreground"
          >
            {t.contact.subtitle}
          </motion.p>
        </div>
      </section>

      <section className="py-12 px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-panel p-8 rounded-3xl"
          >
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">{t.contact.name || "Full Name"}</FormLabel>
                      <FormControl>
                        <motion.div 
                          className="relative"
                          whileFocus={{ scale: 1.02 }}
                        >
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                          <Input 
                            {...field} 
                            placeholder={t.contact.namePlaceholder} 
                            className="h-12 border-border/60 bg-background/70 pl-10 transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 focus:shadow-lg focus:shadow-purple-500/20"
                          />
                        </motion.div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">{t.contact.email}</FormLabel>
                      <FormControl>
                        <motion.div 
                          className="relative"
                          whileFocus={{ scale: 1.02 }}
                        >
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                          <Input 
                            {...field} 
                            type="email" 
                            placeholder={t.contact.emailPlaceholder} 
                            className="h-12 border-border/60 bg-background/70 pl-10 transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 focus:shadow-lg focus:shadow-purple-500/20"
                          />
                        </motion.div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">{t.contact.subject}</FormLabel>
                      <FormControl>
                        <motion.div 
                          className="relative"
                          whileFocus={{ scale: 1.02 }}
                        >
                          <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                          <Input 
                            {...field} 
                            placeholder={t.contact.subjectPlaceholder} 
                            className="h-12 border-border/60 bg-background/70 pl-10 transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 focus:shadow-lg focus:shadow-purple-500/20"
                          />
                        </motion.div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">{t.contact.message}</FormLabel>
                      <FormControl>
                        <motion.div 
                          className="relative"
                          whileFocus={{ scale: 1.02 }}
                        >
                          <MessageSquare className="absolute left-3 top-4 w-5 h-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                          <Textarea 
                            {...field} 
                            placeholder={t.contact.messagePlaceholder} 
                            className="min-h-[150px] border-border/60 bg-background/70 pl-10 pt-3 transition-all focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 focus:shadow-lg focus:shadow-purple-500/20"
                          />
                        </motion.div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button 
                    type="submit" 
                    className="w-full h-14 bg-purple-600 hover:bg-purple-700 text-white font-bold text-lg rounded-xl transition-all flex items-center justify-center gap-2 group shadow-lg shadow-purple-900/30"
                  >
                    {t.contact.sendButton}
                    <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform animate-button-press" />
                  </Button>
                </motion.div>
              </form>
            </Form>
          </motion.div>

          {/* Info & Socials */}
          <div className="space-y-8">
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ staggerChildren: 0.1 }}
              className="space-y-6"
            >
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="glass-panel p-6 rounded-2xl border border-white/10 flex items-start gap-4 hover-lift hover:border-purple-500/50 transition-all"
              >
                <motion.div 
                  className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center flex-shrink-0"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                >
                  <Mail className="w-6 h-6 text-purple-400" />
                </motion.div>
                <div>
                  <h3 className="font-bold text-lg mb-1">{t.contact.supportTitle}</h3>
                  <p className="text-muted-foreground">support@genfashionai.com</p>
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="glass-panel p-6 rounded-2xl border border-white/10 flex items-start gap-4 hover-lift hover:border-indigo-500/50 transition-all"
              >
                <motion.div 
                  className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0"
                  whileHover={{ scale: 1.1, rotate: -5 }}
                >
                  <User className="w-6 h-6 text-indigo-400" />
                </motion.div>
                <div>
                  <h3 className="font-bold text-lg mb-1">{t.contact.partnershipTitle}</h3>
                  <p className="text-muted-foreground">partners@genfashionai.com</p>
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="glass-panel p-6 rounded-2xl hover-lift transition-all"
              >
                <h3 className="font-bold text-lg mb-4">{t.contact.followUs}</h3>
                <div className="flex gap-4">
                  {[
                    { Icon: Instagram, label: "Instagram" },
                    { Icon: SiTiktok, label: "TikTok" },
                    { Icon: Youtube, label: "YouTube" }
                  ].map((social, i) => (
                    <motion.a 
                      key={i}
                      href="#" 
                      initial={{ opacity: 0, scale: 0.8 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 }}
                      whileHover={{ scale: 1.2, y: -4 }}
                      whileTap={{ scale: 0.9 }}
                      className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center hover:bg-purple-500/20 hover:border-purple-500/50 transition-all text-gray-400 hover:text-white group"
                    >
                      <social.Icon className="w-5 h-5 group-hover:animate-bounce" />
                    </motion.a>
                  ))}
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
                className="p-6 rounded-2xl bg-purple-500/5 border border-purple-500/20 hover-lift"
              >
                <p className="text-purple-300 font-medium italic">
                  "Your feedback helps us improve and build a smarter fashion experience for everyone."
                </p>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-24 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-3xl mx-auto"
        >
          <div className="flex items-center justify-center gap-3 mb-12">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <HelpCircle className="w-8 h-8 text-purple-500" />
            </motion.div>
            <h2 className="text-3xl font-bold">{t.contact.faqTitle}</h2>
          </div>
          <Accordion type="single" collapsible className="space-y-4">
            {[
              {
                value: "item-1",
                question: "How long does the style test take?",
                answer: "The AI style analysis takes less than 60 seconds after you answer 8 simple questions."
              },
              {
                value: "item-2",
                question: "Is my style data private?",
                answer: "Yes, your data is used only to generate your personalized style identity and is never shared with third parties without your consent."
              },
              {
                value: "item-3",
                question: "Did the style result match you?",
                answer: "We're constantly improving our AI. If you've taken the test and have feedback, please use the form above to let us know!"
              }
            ].map((item, i) => (
              <motion.div
                key={item.value}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <AccordionItem value={item.value} className="glass-panel rounded-xl px-6 border border-border/60 hover:border-purple-500/30 transition-all">
                  <AccordionTrigger className="hover:no-underline py-4 text-left font-bold hover:text-purple-400 transition-colors">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-400 pb-4 animate-slide-in-up">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </motion.div>
      </section>
    </motion.div>
  );
}
