import { useState, useEffect } from "react";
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
    searchIntent: '',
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

  // Load data from localStorage on component mount
  useEffect(() => {
    // 글감 추출기에서 온 일회성 데이터 먼저 확인
    const savedData = localStorage.getItem('columnData');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setColumnData(parsedData);
        // Clear the localStorage after loading
        localStorage.removeItem('columnData');
        toast({
          title: "글감 데이터 로드 완료",
          description: "글감 추출기에서 선택한 데이터가 자동으로 입력되었습니다",
        });
        return; // 일회성 데이터가 있으면 저장된 진행상황은 무시
      } catch (error) {
        console.error('Error loading column data:', error);
      }
    }

    // 진행상황 복원
    const progressData = localStorage.getItem('columnGeneratorProgress');
    if (progressData) {
      try {
        const parsedData = JSON.parse(progressData);
        setColumnData(parsedData);
      } catch (error) {
        console.error('Error loading progress data:', error);
      }
    }
  }, [toast]);

  // 데이터 변경 시마다 진행상황 자동 저장
  useEffect(() => {
    const saveProgress = setTimeout(() => {
      localStorage.setItem('columnGeneratorProgress', JSON.stringify(columnData));
    }, 1000); // 1초 디바운스

    return () => clearTimeout(saveProgress);
  }, [columnData]);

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

  const loadFromContentExtractor = async () => {
    toast({
      title: "글감 추출기에서 데이터를 가져오려면",
      description: "글감 추출기 탭에서 글감을 선택하고 눈 아이콘을 클릭하세요",
    });
  };

  const loadKeywordsFromAnalyzer = () => {
    // 키워드 분석기에서 저장된 결과 불러오기
    const keywordData = localStorage.getItem('keywordAnalysisResult');
    if (keywordData) {
      try {
        const parsedData = JSON.parse(keywordData);
        if (parsedData.word_frequency && parsedData.word_frequency.length > 0) {
          // 형태소 분석 결과를 쉼표로 구분된 문자열로 변환
          const keywords = parsedData.word_frequency
            .slice(0, 20) // 상위 20개만 선택
            .map((item: {word: string, count: number}) => item.word)
            .join(', ');
          
          setColumnData(prev => ({
            ...prev,
            relatedKeywords: keywords
          }));
          
          toast({
            title: "키워드 불러오기 완료",
            description: `키워드 분석기 결과 ${parsedData.word_frequency.length}개 중 상위 20개를 불러왔습니다`,
          });
        } else {
          toast({
            title: "키워드 없음",
            description: "키워드 분석기에서 분석된 결과가 없습니다. 먼저 키워드 분석을 진행해주세요.",
            variant: "destructive"
          });
        }
      } catch (error) {
        toast({
          title: "불러오기 실패",
          description: "키워드 분석 데이터를 불러오는데 실패했습니다.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "분석 결과 없음",
        description: "키워드 분석기에서 분석을 먼저 진행해주세요.",
        variant: "destructive"
      });
    }
  };

  const loadSearchIntentFromAnalyzer = () => {
    // 키워드 분석기에서 저장된 검색의도 불러오기
    const keywordData = localStorage.getItem('keywordAnalysisResult');
    if (keywordData) {
      try {
        const parsedData = JSON.parse(keywordData);
        if (parsedData.search_intent) {
          setColumnData(prev => ({
            ...prev,
            searchIntent: parsedData.search_intent
          }));
          
          toast({
            title: "검색의도 불러오기 완료",
            description: "키워드 분석기에서 파악한 사용자 검색의도를 불러왔습니다",
          });
        } else {
          toast({
            title: "검색의도 없음",
            description: "키워드 분석기에서 검색의도가 파악되지 않았습니다.",
            variant: "destructive"
          });
        }
      } catch (error) {
        toast({
          title: "불러오기 실패",
          description: "검색의도 데이터를 불러오는데 실패했습니다.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "분석 결과 없음",
        description: "키워드 분석기에서 분석을 먼저 진행해주세요.",
        variant: "destructive"
      });
    }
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
      searchIntent: '',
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
                onLoadSample={loadFromContentExtractor}
                onLoadKeywords={loadKeywordsFromAnalyzer}
                onLoadSearchIntent={loadSearchIntentFromAnalyzer}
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
