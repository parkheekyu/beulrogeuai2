import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function Landing() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: async ({ email, name }: { email: string; name: string }) => {
      return await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, name })
      });
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
        toast({
          title: "로그인 성공",
          description: `안녕하세요, ${data.user.name}님!`,
        });
        // 페이지가 자동으로 홈으로 리다이렉트됩니다
      }
    },
    onError: (error: any) => {
      toast({
        title: "로그인 실패",
        description: error.message || "로그인 중 오류가 발생했습니다",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast({
        title: "이메일을 입력하세요",
        description: "올바른 이메일 주소를 입력해주세요",
        variant: "destructive",
      });
      return;
    }
    
    if (!name.trim()) {
      toast({
        title: "이름을 입력하세요",
        description: "이름을 입력해주세요",
        variant: "destructive",
      });
      return;
    }

    loginMutation.mutate({ email: email.trim(), name: name.trim() });
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-yellow-400 rounded-full mx-auto mb-4 flex items-center justify-center">
            <div className="w-12 h-12 bg-yellow-500 rounded-full relative">
              <div className="absolute top-1 right-1 w-3 h-3 bg-yellow-600 rounded-full"></div>
              <div className="absolute bottom-2 left-2 w-2 h-2 bg-yellow-600 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Login Card */}
        <Card className="shadow-lg border-0">
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email Input */}
              <div>
                <Input
                  type="email"
                  placeholder="이메일"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 text-base bg-blue-50 border-0 placeholder:text-gray-500"
                  disabled={loginMutation.isPending}
                />
              </div>

              {/* Name Input */}
              <div className="relative">
                <Input
                  type="text"
                  placeholder="이름"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 text-base bg-blue-50 border-0 placeholder:text-gray-500 pr-12"
                  disabled={loginMutation.isPending}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              {/* Login Button */}
              <Button
                type="submit"
                className="w-full h-12 bg-teal-500 hover:bg-teal-600 text-white text-base font-medium rounded-md"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "로그인 중..." : "로그인"}
              </Button>
            </form>

            {/* Social Login Placeholder */}
            <div className="mt-6 flex justify-center space-x-4">
              <div className="w-10 h-10 bg-yellow-400 rounded-md flex items-center justify-center">
                <span className="text-white font-bold text-sm">K</span>
              </div>
              <div className="w-10 h-10 bg-green-500 rounded-md flex items-center justify-center">
                <span className="text-white font-bold text-sm">N</span>
              </div>
              <div className="w-10 h-10 bg-blue-500 rounded-md flex items-center justify-center">
                <span className="text-white font-bold text-sm">G</span>
              </div>
            </div>

            {/* Sign Up Link */}
            <div className="text-center mt-6">
              <button className="text-sm text-gray-600 hover:text-gray-800">
                회원가입
              </button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center mt-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">AI 마케팅 솔루션</h1>
          <p className="text-sm text-gray-600">이메일과 이름만으로 간편하게 시작하세요</p>
        </div>
      </div>
    </div>
  );
}