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
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/login", { email, password });
      return await res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
        toast({
          title: "로그인 성공",
          description: `안녕하세요, ${data.user.name}님!`,
        });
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

  const signupMutation = useMutation({
    mutationFn: async ({ email, password, name }: { email: string; password: string; name: string }) => {
      const res = await apiRequest("POST", "/api/auth/signup", { email, password, name });
      return await res.json();
    },
    onSuccess: (data) => {
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
        toast({
          title: "회원가입 성공",
          description: `안녕하세요, ${data.user.name}님! 바로 사용하실 수 있습니다.`,
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "회원가입 실패",
        description: error.message || "회원가입 중 오류가 발생했습니다",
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
    
    if (!password.trim()) {
      toast({
        title: "비밀번호를 입력하세요",
        description: "비밀번호를 입력해주세요",
        variant: "destructive",
      });
      return;
    }

    if (isSignup) {
      if (!name.trim()) {
        toast({
          title: "이름을 입력하세요",
          description: "이름을 입력해주세요",
          variant: "destructive",
        });
        return;
      }
      signupMutation.mutate({ email: email.trim(), password: password.trim(), name: name.trim() });
    } else {
      loginMutation.mutate({ email: email.trim(), password: password.trim() });
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Login Card */}
        <Card className="shadow-lg border-0">
          <CardContent className="p-8">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                {isSignup ? "회원가입" : "로그인"}
              </h1>
              <p className="text-sm text-gray-600">AI 마케팅 솔루션</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Input */}
              <div>
                <Input
                  type="email"
                  placeholder="이메일"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 text-base bg-blue-50 border-0 placeholder:text-gray-500"
                  disabled={loginMutation.isPending || signupMutation.isPending}
                />
              </div>

              {/* Name Input (only for signup) */}
              {isSignup && (
                <div>
                  <Input
                    type="text"
                    placeholder="이름"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-12 text-base bg-blue-50 border-0 placeholder:text-gray-500"
                    disabled={signupMutation.isPending}
                  />
                </div>
              )}

              {/* Password Input */}
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="비밀번호"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 text-base bg-blue-50 border-0 placeholder:text-gray-500 pr-12"
                  disabled={loginMutation.isPending || signupMutation.isPending}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full h-12 bg-teal-500 hover:bg-teal-600 text-white text-base font-medium rounded-md"
                disabled={loginMutation.isPending || signupMutation.isPending}
              >
                {loginMutation.isPending || signupMutation.isPending 
                  ? (isSignup ? "회원가입 중..." : "로그인 중...") 
                  : (isSignup ? "회원가입" : "로그인")
                }
              </Button>
            </form>

            {/* Toggle between login/signup */}
            <div className="text-center mt-6">
              <button 
                onClick={() => setIsSignup(!isSignup)}
                className="text-sm text-gray-600 hover:text-gray-800"
                disabled={loginMutation.isPending || signupMutation.isPending}
              >
                {isSignup ? "이미 계정이 있나요? 로그인" : "계정이 없나요? 회원가입"}
              </button>
            </div>
          </CardContent>
        </Card>

        <div className="text-center mt-6">
          <p className="text-sm text-gray-600">이메일과 비밀번호로 간편하게 시작하세요</p>
        </div>
      </div>
    </div>
  );
}