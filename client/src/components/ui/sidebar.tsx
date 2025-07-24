import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  FileText,
  Target,
  Zap,
  User,
  Copy,
  Edit,
  TrendingUp,
  LogOut,
  PenTool,
  Settings
} from "lucide-react";

const menuItems = [
  { path: "/", label: "대시보드", icon: Settings },
  { path: "/column-generator", label: "칼럼 생성", icon: FileText },
  { path: "/business-profile", label: "사업체 관리", icon: User },
  { path: "/copy-generator", label: "카피 생성", icon: Copy },
  { path: "/keyword-analyzer", label: "키워드 분석", icon: Target },
  { path: "/ad-creator", label: "광고 제작", icon: Zap },
  { path: "/blog-writer", label: "블로그 작성", icon: Edit },
  { path: "/seo-optimizer", label: "SEO 최적화", icon: TrendingUp },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/logout", {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.clear();
      toast({
        title: "로그아웃 완료",
        description: "안전하게 로그아웃되었습니다.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "로그아웃 실패",
        description: error.message || "로그아웃 중 오류가 발생했습니다",
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <div className="w-64 bg-white border-r h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b">
        <h1 className="text-xl font-bold text-gray-800">AI 마케팅</h1>
        {user && (
          <p className="text-sm text-gray-600 mt-1">
            안녕하세요, {user.name}님
          </p>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <li key={item.path}>
                <Link href={item.path}>
                  <a
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-700 border-r-2 border-blue-700"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-800"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-medium">{item.label}</span>
                  </a>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t">
        <Button
          onClick={handleLogout}
          disabled={logoutMutation.isPending}
          variant="ghost"
          className="w-full justify-start text-gray-600 hover:text-gray-800"
        >
          <LogOut className="h-5 w-5 mr-3" />
          {logoutMutation.isPending ? "로그아웃 중..." : "로그아웃"}
        </Button>
      </div>
    </div>
  );
}