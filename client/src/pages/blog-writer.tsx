import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PenTool } from "lucide-react";

export default function BlogWriter() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">블로그 작성기</h1>
          <p className="text-sm text-slate-500">AI 기반 블로그 포스트 자동 생성</p>
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <PenTool className="mr-3 text-primary" size={24} />
                블로그 작성기
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center py-12">
              <PenTool className="w-24 h-24 mx-auto mb-6 text-slate-300" />
              <h2 className="text-2xl font-bold text-slate-700 mb-4">준비 중입니다</h2>
              <p className="text-slate-500 max-w-md mx-auto">
                AI 기반 블로그 작성 기능을 개발 중입니다. 
                곧 만나보실 수 있습니다.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
