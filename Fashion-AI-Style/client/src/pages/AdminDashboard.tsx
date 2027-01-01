import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Users,
  Sparkles,
  Image as ImageIcon,
  FolderOpen,
  FileText,
  BarChart3,
  Star,
  Flag,
  CreditCard,
  Settings,
  ScrollText,
  Trash2,
  ShieldCheck,
  Search,
  Menu,
  RefreshCw,
  UserCheck,
  UserX,
  Mail,
  Calendar,
  ExternalLink,
  CheckCircle2,
  Database,
  UserPlus
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { apiClient } from "@/lib/apiClient";
import { collection, getDocs } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "designs", label: "Designs", icon: ImageIcon },
  { id: "ai", label: "AI Requests", icon: Sparkles },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

async function fetchAllUsers(): Promise<any[]> {
  return apiClient.get<any[]>("/api/admin/users");
}

/**
 * Fetch stats from Firestore & backend
 */
async function fetchAdminStats() {
  let totalUsers = 0;
  let totalDesigns = 0;
  let totalChats = 0;
  let totalQuizzes = 0;

  try {
    const [usersSnap, designsSnap, chatsSnap] = await Promise.all([
      getDocs(collection(db, "users")).catch(() => null),
      getDocs(collection(db, "designs")).catch(() => null),
      getDocs(collection(db, "chats")).catch(() => null),
    ]);

    if (usersSnap) {
      totalUsers = usersSnap.size;
      usersSnap.forEach((d) => {
        const data = d.data();
        if (data.styleResult || data.styleDNA || data.quizAnswers) {
          totalQuizzes++;
        }
      });
    }
    if (designsSnap) totalDesigns = designsSnap.size;
    if (chatsSnap) totalChats = chatsSnap.size;
  } catch (err) {
    console.warn("[Admin] Direct stats count failed:", err);
  }

  // If Firestore didn't have data, try backend stats
  if (totalUsers === 0 && totalDesigns === 0) {
    try {
      const backendStats = await apiClient.get<any>("/api/admin/stats");
      if (backendStats) {
        totalUsers = backendStats.totalUsers || 0;
        totalDesigns = backendStats.totalDesigns || 0;
        totalChats = backendStats.totalChats || 0;
        totalQuizzes = backendStats.totalQuizzes || 0;
      }
    } catch {}
  }

  return { totalUsers, totalDesigns, totalChats, totalQuizzes };
}

function DashboardOverview({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ["adminStats"],
    queryFn: fetchAdminStats,
  });

  const { data: users } = useQuery({
    queryKey: ["adminUsers"],
    queryFn: fetchAllUsers,
  });

  const recentUsers = users?.slice(0, 5) || [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-purple-900/30 via-indigo-900/20 to-purple-950/40 border border-purple-500/20 backdrop-blur-md">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            GenFashion AI Management Hub
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Real-time synchronization with Firestore database & backend services.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Firestore Live
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="border-white/10 bg-white/5 hover:bg-white/10 text-white"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Sync
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm hover:border-purple-500/40 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-400">Total Users</p>
              <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-bold">{isLoading ? "..." : stats?.totalUsers || 0}</p>
            <p className="text-xs text-purple-300/70 mt-2">Registered in Firestore</p>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm hover:border-indigo-500/40 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-400">Style Quizzes</p>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-bold">{isLoading ? "..." : stats?.totalQuizzes || 0}</p>
            <p className="text-xs text-indigo-300/70 mt-2">Style DNA analyzed</p>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm hover:border-pink-500/40 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-400">AI Designs</p>
              <div className="w-9 h-9 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-400">
                <ImageIcon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-bold">{isLoading ? "..." : stats?.totalDesigns || 0}</p>
            <p className="text-xs text-pink-300/70 mt-2">Generated fashion items</p>
          </CardContent>
        </Card>

        <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm hover:border-emerald-500/40 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-gray-400">AI Stylist Chats</p>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-bold">{isLoading ? "..." : stats?.totalChats || 0}</p>
            <p className="text-xs text-emerald-400/80 mt-2">Active AI conversations</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Users Preview */}
      <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-lg">Recent Users</CardTitle>
            <CardDescription className="text-gray-400">Latest accounts synced from Firestore</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate("users")}
            className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10"
          >
            View All Users →
          </Button>
        </CardHeader>
        <CardContent>
          {recentUsers.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              No recent users registered yet.
            </div>
          ) : (
            <div className="space-y-3">
              {recentUsers.map((u: any) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-purple-500/20 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-bold text-sm text-white">
                      {(u.name?.[0] || u.email?.[0] || "U").toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-white">{u.name}</p>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {u.styleResult && (
                      <Badge variant="outline" className="border-indigo-500/30 text-indigo-300 text-xs hidden sm:inline-flex">
                        {u.styleResult}
                      </Badge>
                    )}
                    <Badge
                      variant={u.role === "admin" ? "default" : "secondary"}
                      className={
                        u.role === "admin"
                          ? "bg-purple-600 hover:bg-purple-700 text-white"
                          : "bg-white/10 text-gray-300"
                      }
                    >
                      {u.role || "user"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function UsersPanel() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const { data: users, isLoading, refetch } = useQuery({
    queryKey: ["adminUsers"],
    queryFn: fetchAllUsers,
  });

  // Delete User Mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiClient.delete("/api/admin/users/" + encodeURIComponent(id)),
    onSuccess: () => {
      toast({
        title: "User Deleted",
        description: "The user has been removed from Firestore and backend storage.",
      });
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: err.message || "Failed to delete user.",
      });
    },
  });

  const filteredUsers = (users || []).filter((u: any) => {
    const matchesSearch =
      (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.styleResult && u.styleResult.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesRole = roleFilter === "all" || (u.role || "user").toLowerCase() === roleFilter.toLowerCase();

    return matchesSearch && matchesRole;
  });

  return (
    <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-400" />
            User Management ({filteredUsers.length})
          </CardTitle>
          <CardDescription className="text-gray-400">
            View and search platform accounts. Administrator access is provisioned securely.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="border-white/10 bg-white/5 hover:bg-white/10 text-white text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, or style archetype..."
              className="pl-9 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
            />
          </div>
          <div className="flex gap-1.5 p-1 bg-white/5 rounded-lg border border-white/10 self-start">
            {["all", "admin", "user", "seller"].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1 text-xs rounded-md capitalize font-medium transition-all ${
                  roleFilter === r
                    ? "bg-purple-600 text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Users Table */}
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <Table>
            <TableHeader className="bg-white/[0.03]">
              <TableRow className="border-white/10 hover:bg-transparent">
                <TableHead className="text-gray-400 font-medium">User</TableHead>
                <TableHead className="text-gray-400 font-medium">Email</TableHead>
                <TableHead className="text-gray-400 font-medium">Style DNA</TableHead>
                <TableHead className="text-gray-400 font-medium">Role</TableHead>
                <TableHead className="text-gray-400 font-medium text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-purple-400" />
                      Loading users from Firestore...
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length > 0 ? (
                filteredUsers.map((user: any) => (
                  <TableRow key={user.id} className="border-white/10 hover:bg-white/[0.03] transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-xs font-bold text-white">
                          {(user.name?.[0] || user.email?.[0] || "U").toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-white">{user.name}</p>
                          <p className="text-[11px] text-gray-500 font-mono">ID: {user.id.slice(0, 10)}...</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-300 text-sm">
                      {user.email}
                    </TableCell>
                    <TableCell>
                      {user.styleResult ? (
                        <Badge variant="outline" className="border-purple-500/30 text-purple-300 text-xs">
                          {user.styleResult}
                        </Badge>
                      ) : (
                        <span className="text-xs text-gray-500 italic">Not taken</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{user.role === "admin" ? "Admin" : "User"}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete user ${user.name || user.email}?`)) {
                            deleteMutation.mutate(user.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto text-center">
                      <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-400 mb-3">
                        <Users className="w-6 h-6" />
                      </div>
                      <h4 className="text-base font-semibold text-white mb-1">No users found</h4>
                      <p className="text-xs text-gray-400 mb-4">
                        {searchTerm
                          ? "No user matches your search query."
                          : "No user accounts have been created in Firestore yet. Sign up or create a test user to populate this list."}
                      </p>
                      
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function DesignsPanel() {
  const { data: designs, isLoading } = useQuery({
    queryKey: ["adminDesigns"],
    queryFn: async () => {
      try {
        const snap = await getDocs(collection(db, "designs"));
        const list: any[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        if (list.length > 0) return list;
      } catch {}
      return apiClient.get<any[]>("/api/admin/designs").catch(() => []);
    },
  });

  return (
    <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-pink-400" />
          AI Generated Designs ({designs?.length || 0})
        </CardTitle>
        <CardDescription className="text-gray-400">
          Explore all AI fashion designs generated by users across the platform.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="py-12 text-center text-gray-400">Loading designs...</div>
        ) : !designs || designs.length === 0 ? (
          <div className="py-16 text-center text-gray-400 border border-white/10 border-dashed rounded-xl">
            <ImageIcon className="w-10 h-10 mx-auto text-gray-500 mb-2" />
            <p className="font-medium text-white">No designs generated yet</p>
            <p className="text-xs text-gray-400 mt-1">Users will see their AI designs displayed here once created.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {designs.map((design: any) => (
              <div key={design.id} className="rounded-xl overflow-hidden border border-white/10 bg-black/40 group">
                <div className="aspect-square bg-gray-900 overflow-hidden relative">
                  {design.imageUrl ? (
                    <img
                      src={design.imageUrl}
                      alt={design.prompt || "Fashion Design"}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-600">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="text-xs text-gray-300 font-medium line-clamp-2">{design.prompt || "AI Fashion Outfit"}</p>
                  <p className="text-[10px] text-gray-500 mt-2 font-mono">User: {design.userId || "Anonymous"}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AIRequestsPanel() {
  const { data: chats, isLoading } = useQuery({
    queryKey: ["adminChats"],
    queryFn: async () => {
      try {
        const snap = await getDocs(collection(db, "chats"));
        const list: any[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        if (list.length > 0) return list;
      } catch {}
      return apiClient.get<any[]>("/api/admin/chats").catch(() => []);
    },
  });

  return (
    <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-400" />
          AI Stylist Requests & Chat Logs
        </CardTitle>
        <CardDescription className="text-gray-400">
          Monitor conversational style recommendations and prompt performance.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="py-12 text-center text-gray-400">Loading AI chats...</div>
        ) : !chats || chats.length === 0 ? (
          <div className="py-16 text-center text-gray-400 border border-white/10 border-dashed rounded-xl">
            <Sparkles className="w-10 h-10 mx-auto text-gray-500 mb-2" />
            <p className="font-medium text-white">No chat sessions recorded yet</p>
            <p className="text-xs text-gray-400 mt-1">Stylist AI conversations will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {chats.map((chat: any) => (
              <div key={chat.id} className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-purple-400">User: {chat.userId || "Anonymous"}</span>
                  <span className="text-[11px] text-gray-500">{new Date(chat.createdAt || Date.now()).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-gray-200">{chat.content || chat.message || "Fashion styling inquiry"}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AnalyticsPanel() {
  const { data: users } = useQuery({
    queryKey: ["adminUsers"],
    queryFn: fetchAllUsers,
  });

  // Calculate style archetype counts
  const styleCounts: Record<string, number> = {};
  users?.forEach((u: any) => {
    const style = u.styleResult || "Uncategorized";
    styleCounts[style] = (styleCounts[style] || 0) + 1;
  });

  return (
    <div className="space-y-6">
      <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            Style DNA Archetype Distribution
          </CardTitle>
          <CardDescription className="text-gray-400">
            Breakdown of personal fashion aesthetics identified across user quizzes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(styleCounts).length === 0 ? (
              <p className="text-center py-8 text-gray-500">No quiz data available yet.</p>
            ) : (
              Object.entries(styleCounts).map(([style, count]) => {
                const total = users?.length || 1;
                const percentage = Math.round((count / total) * 100);
                return (
                  <div key={style} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-gray-200">{style}</span>
                      <span className="text-gray-400">{count} users ({percentage}%)</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsPanel() {
  return (
    <Card className="border-white/10 bg-white/5 text-white backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-gray-400" />
          System & Database Configuration
        </CardTitle>
        <CardDescription className="text-gray-400">
          Environment and storage status.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] flex items-center justify-between">
          <div>
            <p className="font-medium text-sm text-white">Database Provider</p>
            <p className="text-xs text-gray-400">Google Firebase Firestore (genfashionai-979d0)</p>
          </div>
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Connected</Badge>
        </div>

        <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] flex items-center justify-between">
          <div>
            <p className="font-medium text-sm text-white">Super Admin Email</p>
            <p className="text-xs text-gray-400">genfashionai1@gmail.com</p>
          </div>
          <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">Root Admin</Badge>
        </div>

        <div className="p-4 rounded-xl border border-white/10 bg-white/[0.02] flex items-center justify-between">
          <div>
            <p className="font-medium text-sm text-white">API Gateway</p>
            <p className="text-xs text-gray-400">Express REST Backend with Bearer JWT Auth</p>
          </div>
          <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">Active</Badge>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { role, firebaseUser } = useAuth();

  const ActiveComponent = () => {
    switch (activeTab) {
      case "dashboard": return <DashboardOverview onNavigate={setActiveTab} />;
      case "users": return <UsersPanel />;
      case "designs": return <DesignsPanel />;
      case "ai": return <AIRequestsPanel />;
      case "analytics": return <AnalyticsPanel />;
      case "settings": return <SettingsPanel />;
      default: return <DashboardOverview onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#09090b] text-white">
      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-white/10 bg-[#0c0c0e] transition-transform lg:static lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-none">GenFashion</h2>
              <span className="text-xs text-purple-400 font-medium">Admin Control</span>
            </div>
          </div>

          <nav className="space-y-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-purple-600/15 text-purple-300 border border-purple-500/30 shadow-sm"
                      : "text-gray-400 hover:bg-white/5 hover:text-white border border-transparent"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? "text-purple-400" : "text-gray-400"}`} />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="flex items-center justify-between border-b border-white/10 p-4 lg:px-8 bg-[#0c0c0e]/50 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="lg:hidden text-gray-300 hover:text-white hover:bg-white/10" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-bold capitalize">
              {tabs.find(t => t.id === activeTab)?.label || "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-white">{firebaseUser?.email || "Admin User"}</p>
              <p className="text-[10px] text-purple-400 uppercase font-mono tracking-wider">{role || "ADMIN"}</p>
            </div>
            <Badge variant="outline" className="border-purple-500/40 bg-purple-500/10 text-purple-300 px-3 py-1">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              {role?.toUpperCase() || "ADMIN"}
            </Badge>
          </div>
        </header>

        <div className="p-4 lg:p-8 max-w-7xl mx-auto">
          <ActiveComponent />
        </div>
      </main>
    </div>
  );
}
