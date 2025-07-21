import { useState } from "react";
import { Link, useLocation } from "wouter";
import { FileText, PenTool, Search, Sparkles, Building, Circle, Palette, BarChart3 } from "lucide-react";

const navigationItems = [
  {
    id: "business-profile",
    label: "사업체 프로필",
    icon: Building,
    path: "/business-profile",
  },
  {
    id: "content-extractor",
    label: "글감 추출기",
    icon: PenTool,
    path: "/content-extractor",
  },
  {
    id: "column-generator",
    label: "칼럼 생성기",
    icon: FileText,
    path: "/",
  },
  {
    id: "seo-optimizer",
    label: "SEO 최적화", 
    icon: Search,
    path: "/seo-optimizer",
  },
  {
    id: "copy-generator",
    label: "카피 생성기",
    icon: Palette,
    path: "/copy-generator",
  },
  {
    id: "keyword-analyzer",
    label: "키워드 분석기",
    icon: BarChart3,
    path: "/keyword-analyzer",
  },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 bg-white border-r border-slate-200 flex flex-col">
      {/* Logo/Brand */}
      <div className="h-16 flex items-center px-6 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <FileText className="text-white text-sm" />
          </div>
          <span className="font-bold text-lg text-slate-800">AI Creator</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex-1 px-4 py-6">
        <div className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.path;
            
            return (
              <Link key={item.id} href={item.path}>
                <button className={`w-full flex items-center px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-primary/10 border border-primary/20 text-primary' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}>
                  <Icon className={`mr-3 ${isActive ? 'text-primary' : ''}`} size={16} />
                  <span>{item.label}</span>
                  <div className={`ml-auto text-xs transition-opacity ${isActive ? 'opacity-100' : 'opacity-0'}`}>
                    ›
                  </div>
                </button>
              </Link>
            );
          })}
        </div>

        {/* Feature Badge */}
        <div className="mt-8 p-4 bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border border-primary/20">
          <div className="flex items-center space-x-2 mb-2">
            <Sparkles className="text-primary w-4 h-4" />
            <span className="text-sm font-semibold text-primary">AI 추천</span>
          </div>
          <p className="text-xs text-primary/80">키워드만 입력하면 AI가 자동으로 모든 필드를 채워드립니다</p>
        </div>
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-200">
        <div className="text-xs text-slate-500 space-y-1">
          <div>버전 1.0.0</div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-emerald-400 rounded-full" />
            <span>서비스 정상</span>
          </div>
        </div>
      </div>
    </div>
  );
}
