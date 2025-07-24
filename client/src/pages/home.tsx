import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, FileText, Megaphone, User, LogOut } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI 마케팅 툴</h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5 text-gray-600 dark:text-gray-300" />
              <span className="text-gray-700 dark:text-gray-300">
                {user?.firstName || user?.email || '사용자'}님
              </span>
            </div>
            <Button 
              variant="ghost" 
              onClick={() => window.location.href = '/api/logout'}
              className="text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
            >
              <LogOut className="h-4 w-4 mr-2" />
              로그아웃
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            대시보드
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            AI 마케팅 도구들을 활용하여 성공적인 마케팅을 시작하세요
          </p>
        </div>

        {/* Service Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Link href="/keyword-analyzer">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <BarChart3 className="h-12 w-12 text-blue-600 mb-4" />
                <CardTitle>키워드 분석기</CardTitle>
                <CardDescription>
                  네이버 검색 결과 기반의 정교한 키워드 분석과 형태소 분석
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/column-generator">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <FileText className="h-12 w-12 text-green-600 mb-4" />
                <CardTitle>칼럼 생성기</CardTitle>
                <CardDescription>
                  AI 기반 SEO 최적화 칼럼 자동 생성 및 키워드 밀도 분석
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/ad-creator">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <Megaphone className="h-12 w-12 text-purple-600 mb-4" />
                <CardTitle>광고 소재 제작</CardTitle>
                <CardDescription>
                  AI 명령어로 손쉬운 광고 소재 제작 및 템플릿 관리
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/business-profile">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <User className="h-12 w-12 text-orange-600 mb-4" />
                <CardTitle>사업체 프로필</CardTitle>
                <CardDescription>
                  사업체 정보 관리 및 모든 AI 서비스에 자동 적용
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/blog-writer">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <FileText className="h-12 w-12 text-indigo-600 mb-4" />
                <CardTitle>블로그 작성기</CardTitle>
                <CardDescription>
                  다양한 주제의 블로그 포스트 자동 생성 및 최적화
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/seo-optimizer">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow duration-200">
              <CardHeader>
                <BarChart3 className="h-12 w-12 text-red-600 mb-4" />
                <CardTitle>SEO 최적화</CardTitle>
                <CardDescription>
                  콘텐츠 SEO 분석 및 검색 엔진 최적화 가이드
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">200+</div>
              <p className="text-sm text-gray-600 dark:text-gray-300">동시 접속 지원</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">AI 기반</div>
              <p className="text-sm text-gray-600 dark:text-gray-300">콘텐츠 생성</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-purple-600">실시간</div>
              <p className="text-sm text-gray-600 dark:text-gray-300">키워드 분석</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-600">개인화</div>
              <p className="text-sm text-gray-600 dark:text-gray-300">사업체 관리</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}