import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles, BarChart3, FileText, Megaphone, TrendingUp, Users } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-gray-900/80">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI 마케팅 툴</h1>
          </div>
          <Button onClick={() => window.location.href = '/api/login'}>
            로그인
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center">
          <h2 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">
            학원 원장님을 위한<br />
            <span className="text-blue-600">올인원 AI 마케팅 솔루션</span>
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto">
            네이버 수준의 키워드 분석부터 AI 칼럼 생성, 광고 소재 제작까지
            모든 마케팅 업무를 하나의 플랫폼에서 해결하세요
          </p>
          <Button 
            size="lg" 
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
            onClick={() => window.location.href = '/api/login'}
          >
            지금 시작하기
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 bg-white dark:bg-gray-900">
        <div className="container mx-auto">
          <h3 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-12">
            핵심 기능
          </h3>
          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <BarChart3 className="h-12 w-12 text-blue-600 mb-4" />
                <CardTitle>네이버급 키워드 분석</CardTitle>
                <CardDescription>
                  검색의도 분석, 형태소 분석, TF-IDF 스코어링으로 정교한 키워드 전략 수립
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <FileText className="h-12 w-12 text-green-600 mb-4" />
                <CardTitle>AI 칼럼 자동 생성</CardTitle>
                <CardDescription>
                  사업체 프로필과 키워드 분석을 기반으로 SEO 최적화된 고품질 칼럼 자동 생성
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Megaphone className="h-12 w-12 text-purple-600 mb-4" />
                <CardTitle>광고 소재 제작</CardTitle>
                <CardDescription>
                  AI 명령어로 쉽고 빠른 광고 소재 제작 및 다양한 플랫폼 최적화
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <TrendingUp className="h-12 w-12 text-orange-600 mb-4" />
                <CardTitle>콘텐츠 트렌드 분석</CardTitle>
                <CardDescription>
                  시장 동향과 경쟁사 분석을 통한 콘텐츠 아이디어 자동 추천
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Users className="h-12 w-12 text-red-600 mb-4" />
                <CardTitle>사업체 프로필 관리</CardTitle>
                <CardDescription>
                  개별 로그인으로 사업체 정보를 안전하게 관리하고 모든 서비스에 활용
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Sparkles className="h-12 w-12 text-indigo-600 mb-4" />
                <CardTitle>200명 동시 접속 지원</CardTitle>
                <CardDescription>
                  큐 시스템과 세션 격리로 안정적인 대용량 서비스 제공
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-blue-600">
        <div className="container mx-auto text-center">
          <h3 className="text-3xl font-bold text-white mb-6">
            지금 바로 시작해보세요
          </h3>
          <p className="text-xl text-blue-100 mb-8">
            무료로 시작하여 AI 마케팅의 강력함을 경험해보세요
          </p>
          <Button 
            size="lg" 
            variant="secondary"
            className="px-8 py-3 text-lg"
            onClick={() => window.location.href = '/api/login'}
          >
            무료 시작하기
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 px-4">
        <div className="container mx-auto text-center">
          <p>&copy; 2025 AI 마케팅 툴. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}