import { useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import AiAutoFill from "@/components/column/ai-auto-fill";
import ContentForm from "@/components/column/content-form";
import BusinessProfileForm from "@/components/column/business-profile-form";
import PdfUpload from "@/components/column/pdf-upload";
import QuickActions from "@/components/column/quick-actions";
import KeywordAnalysisComponent from "@/components/column/keyword-analysis";
import ProgressSteps from "@/components/column/progress-steps";
import GeneratedContent from "@/components/column/generated-content";
import type { ColumnData, BusinessProfile, KeywordAnalysis, GeneratedColumn } from "@/lib/types";

export default function ColumnGenerator() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfContent, setPdfContent] = useState("");
  const { toast } = useToast();

  const [columnData, setColumnData] = useState<ColumnData>({
    mainKeyword: '',
    relatedKeywords: '',
    topic: '',
    title: '',
    subtitles: ['', '', ''],
    category: '',
    targetAudience: '',
    problem: '',
    solution: '',
    actionInduction: '',
    businessProfile: {
      writerName: '',
      businessName: '',
      position: '',
      experience: '',
      achievements: '',
      specialties: '',
      differentiators: '',
      credentials: '',
      contact: ''
    }
  });

  const [generatedColumn, setGeneratedColumn] = useState<GeneratedColumn | null>(null);
  const [keywordAnalysis, setKeywordAnalysis] = useState<KeywordAnalysis | null>(null);

  const handleDataChange = (field: keyof ColumnData, value: any) => {
    setColumnData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleBusinessProfileChange = (field: keyof BusinessProfile, value: string) => {
    setColumnData(prev => ({
      ...prev,
      businessProfile: {
        ...prev.businessProfile,
        [field]: value
      }
    }));
  };

  const handleAutoFillData = (data: Partial<ColumnData>) => {
    setColumnData(prev => ({
      ...prev,
      ...data
    }));
  };

  const loadSampleData = () => {
    setColumnData({
      mainKeyword: '발표불안증',
      relatedKeywords: '스피치, 긴장완화, 발표기법, 자신감, 프레젠테이션',
      topic: '발표 불안 극복',
      title: '발표불안증, 긴급할 때 사용하는 3가지',
      subtitles: ['긴장 이완 훈련', '인지 재구조화 훈련', '시각화 훈련'],
      category: 'speech',
      targetAudience: '회사에서 업무 보고 및 회의 발표를 앞두고 있는 사람',
      problem: '사람들 앞에서 심장이 두근거리고 떨림, 불안감이 있음',
      solution: '심리적인 연구를 바탕으로 본질적인 해결책을 알려줌',
      actionInduction: '전문가를 찾는 방법에 대한 칼럼 읽게 만들기',
      businessProfile: {
        writerName: '남현준',
        businessName: '플러스스피치 학원',
        position: '대표원장',
        experience: '20여 년간 스피치를 연구하며 약 1만 명의 수강생분들과 함께 했습니다',
        achievements: '최근 5년간 95.5%라는 만족도를 보이며, 강남지역에서 압도적인 인기를 얻고 있습니다',
        specialties: '발표불안 극복, 스피치 교육, 보이스 트레이닝, 면접 코칭',
        differentiators: '심리학 기반 접근법으로 근본적인 해결책 제시, 1:1 맞춤형 코칭 시스템',
        credentials: '스피치 지도사 1급, 심리상담사 2급, NLP 전문가',
        contact: '1588-1234'
      }
    });

    toast({
      title: "샘플 데이터가 로드되었습니다",
    });
  };

  const generateColumn = async () => {
    if (!columnData.mainKeyword || !columnData.title || !columnData.category || !columnData.targetAudience || !columnData.problem) {
      toast({
        title: "필수 항목을 모두 입력해주세요",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    setCurrentStep(3);

    try {
      const response = await apiRequest("POST", "/api/columns/generate", {
        ...columnData,
        pdfContent: pdfContent || undefined
      });

      const result: GeneratedColumn = await response.json();
      setGeneratedColumn(result);
      setKeywordAnalysis(result.keywordAnalysis);

      toast({
        title: "칼럼이 성공적으로 생성되었습니다!",
      });
    } catch (error) {
      console.error('Column generation error:', error);
      toast({
        title: "칼럼 생성 중 오류가 발생했습니다",
        description: error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setColumnData({
      mainKeyword: '',
      relatedKeywords: '',
      topic: '',
      title: '',
      subtitles: ['', '', ''],
      category: '',
      targetAudience: '',
      problem: '',
      solution: '',
      actionInduction: '',
      businessProfile: {
        writerName: '',
        businessName: '',
        position: '',
        experience: '',
        achievements: '',
        specialties: '',
        differentiators: '',
        credentials: '',
        contact: ''
      }
    });
    setGeneratedColumn(null);
    setKeywordAnalysis(null);
    setPdfContent('');
    setCurrentStep(1);

    toast({
      title: "모든 입력이 초기화되었습니다",
    });
  };

  const saveProgress = () => {
    localStorage.setItem('columnGeneratorData', JSON.stringify(columnData));
    toast({
      title: "진행상황이 저장되었습니다",
    });
  };

  const analyzeKeywords = () => {
    if (generatedColumn) {
      setKeywordAnalysis(generatedColumn.keywordAnalysis);
      toast({
        title: "키워드 분석이 새로고침되었습니다",
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">칼럼 생성기</h1>
          <p className="text-sm text-slate-500">AI를 활용한 전문 칼럼 자동 생성</p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Progress Indicator */}
          <div className="flex items-center space-x-2 bg-slate-100 px-3 py-1.5 rounded-full">
            <div className="w-2 h-2 bg-primary rounded-full"></div>
            <span className="text-sm font-medium text-slate-700">{currentStep}단계</span>
            <span className="text-xs text-slate-500">/ 3단계</span>
          </div>
          <Button onClick={saveProgress} disabled={isGenerating}>
            <Save className="w-4 h-4 mr-2" />
            저장
          </Button>
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">
          {/* AI Auto-Fill Section */}
          <AiAutoFill onDataFilled={handleAutoFillData} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Form Inputs */}
            <div className="lg:col-span-2 space-y-6">
              <ContentForm 
                data={columnData}
                onChange={handleDataChange}
                onLoadSample={loadSampleData}
              />
              
              <BusinessProfileForm 
                profile={columnData.businessProfile}
                onChange={handleBusinessProfileChange}
              />

              <PdfUpload onContentExtracted={setPdfContent} />
            </div>

            {/* Right Column: Actions & Results */}
            <div className="space-y-6">
              <QuickActions
                onGenerate={generateColumn}
                onReset={resetForm}
                onSave={saveProgress}
                isGenerating={isGenerating}
              />

              <KeywordAnalysisComponent
                analysis={keywordAnalysis}
                onRefresh={analyzeKeywords}
              />

              <ProgressSteps currentStep={currentStep} />

              <GeneratedContent
                content={generatedColumn?.content || ''}
                wordCount={generatedColumn?.wordCount || 0}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
