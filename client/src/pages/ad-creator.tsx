import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Sparkles, Copy, Download, Image, FileText, Palette, Target, Upload, X } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const adFormSchema = z.object({
  platform: z.string().min(1, "플랫폼을 선택해주세요"),
  format: z.string().min(1, "형식을 선택해주세요"),
  businessBrief: z.string().min(10, "광고 기획을 최소 10자 이상 입력해주세요"),
  referenceImage: z.any().optional(),
  headline: z.string().optional(),
  ctaText: z.string().optional(),
  targetKeywords: z.string().optional(),
  tone: z.string().optional(),
});

type AdFormData = z.infer<typeof adFormSchema>;

interface AdResult {
  textContent: {
    headline: string;
    title?: string;
    bodyText: string;
    description?: string;
    ctaText: string;
    hashtags: string[];
  };
  preview: string;
  imageUrl?: string;
}

export default function AdCreator() {
  const [adResult, setAdResult] = useState<AdResult | null>(null);
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [referenceImagePreview, setReferenceImagePreview] = useState<string | null>(null);
  const { toast } = useToast();

  const form = useForm<AdFormData>({
    resolver: zodResolver(adFormSchema),
    defaultValues: {
      platform: "",
      format: "",
      businessBrief: "",
      referenceImage: null,
      headline: "",
      ctaText: "",
      targetKeywords: "",
      tone: "professional",
    },
  });

  // Get business profile for auto-fill
  const { data: businessProfile } = useQuery({
    queryKey: ["/api/business-profile"],
  });

  const generateAdMutation = useMutation({
    mutationFn: async (data: AdFormData) => {
      console.log('Starting ad generation...', data);
      console.log('Reference image state:', referenceImage);
      
      const formData = new FormData();
      formData.append('platform', data.platform);
      formData.append('format', data.format);
      formData.append('businessBrief', data.businessBrief);
      if (data.headline) formData.append('headline', data.headline);
      if (data.ctaText) formData.append('ctaText', data.ctaText);
      if (data.targetKeywords) formData.append('targetKeywords', data.targetKeywords);
      if (data.tone) formData.append('tone', data.tone);
      if (referenceImage) {
        console.log('Appending reference image to FormData:', referenceImage.name, referenceImage.size);
        formData.append('referenceImage', referenceImage);
      }

      console.log('FormData prepared, sending request...');

      const response = await fetch("/api/ads/generate", {
        method: "POST",
        body: formData,
      });

      console.log('Response received:', response.status);

      if (!response.ok) {
        const error = await response.text();
        console.error('API Error:', error);
        throw new Error(error);
      }

      const result = await response.json();
      console.log('Ad generation successful:', result);
      return result;
    },
    onSuccess: (data: AdResult) => {
      console.log('Mutation success, setting result:', data);
      setAdResult(data);
      toast({
        title: "광고 소재 생성 완료",
        description: "AI가 생성한 광고 소재를 확인해보세요.",
      });
    },
    onError: (error) => {
      console.error('Mutation error:', error);
      toast({
        title: "생성 실패",
        description: error instanceof Error ? error.message : "광고 소재 생성에 실패했습니다",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AdFormData) => {
    generateAdMutation.mutate(data);
  };

  const loadBusinessInfo = () => {
    if (businessProfile) {
      form.setValue("businessBrief", `${businessProfile.businessName} - ${businessProfile.businessDescription}`);
      toast({
        title: "사업체 정보 불러오기 완료",
        description: "저장된 사업체 정보를 양식에 적용했습니다.",
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "복사 완료",
      description: "클립보드에 복사되었습니다.",
    });
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "파일 크기 초과",
          description: "이미지 파일은 10MB 이하만 업로드 가능합니다.",
          variant: "destructive",
        });
        return;
      }

      if (!file.type.startsWith('image/')) {
        toast({
          title: "잘못된 파일 형식",
          description: "이미지 파일만 업로드 가능합니다.",
          variant: "destructive",
        });
        return;
      }

      setReferenceImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setReferenceImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      
      form.setValue("referenceImage", file);
      toast({
        title: "이미지 업로드 완료",
        description: "레퍼런스 이미지가 업로드되었습니다.",
      });
    }
  };

  const removeReferenceImage = () => {
    setReferenceImage(null);
    setReferenceImagePreview(null);
    form.setValue("referenceImage", null);
    toast({
      title: "이미지 제거 완료",
      description: "레퍼런스 이미지가 제거되었습니다.",
    });
  };

  const platformOptions = [
    { value: "meta", label: "Meta (페이스북/인스타그램)" },
    { value: "google", label: "구글 애드워즈" },
    { value: "kakao", label: "카카오 비즈보드" },
    { value: "flyer", label: "전단지/인쇄물" },
  ];

  const getFormatOptions = (platform: string) => {
    switch (platform) {
      case "meta":
        return [
          { value: "1:1", label: "정사각형 (1:1)" },
          { value: "9:16", label: "스토리 (9:16)" },
          { value: "16:9", label: "가로형 (16:9)" },
        ];
      case "google":
        return [
          { value: "search", label: "검색 광고" },
          { value: "display", label: "디스플레이 광고" },
          { value: "responsive", label: "반응형 광고" },
        ];
      case "kakao":
        return [
          { value: "moment", label: "모먼트 광고" },
          { value: "talk", label: "톡보드" },
          { value: "banner", label: "배너 광고" },
        ];
      case "flyer":
        return [
          { value: "a4", label: "A4 전단지" },
          { value: "postcard", label: "엽서형" },
          { value: "banner", label: "현수막" },
        ];
      default:
        return [];
    }
  };

  return (
    <div className="flex-1 overflow-hidden bg-slate-50">
      <div className="h-full flex">
        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="bg-white border-b border-slate-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-slate-800 flex items-center">
                  <Palette className="mr-3 text-primary" />
                  광고 소재 생성기
                </h1>
                <p className="text-slate-600 mt-1">AI로 플랫폼별 최적화된 광고 소재를 생성하세요</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-auto">
            <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Target className="mr-2" />
                      광고 설정
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="platform"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>광고 플랫폼</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="플랫폼 선택" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {platformOptions.map((option) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="format"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>광고 형식</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="형식 선택" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {getFormatOptions(form.watch("platform")).map((option) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="businessBrief"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center justify-between">
                                광고 기획
                                {businessProfile && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={loadBusinessInfo}
                                  >
                                    사업체 정보 불러오기
                                  </Button>
                                )}
                              </FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="어떤 광고를 만들지 기획 내용을 입력해주세요"
                                  {...field}
                                  rows={3}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Reference Image Upload */}
                        <FormField
                          control={form.control}
                          name="referenceImage"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>레퍼런스 광고 (선택사항)</FormLabel>
                              <FormControl>
                                <div className="space-y-4">
                                  {!referenceImagePreview ? (
                                    <div className="relative border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-slate-400 transition-colors cursor-pointer">
                                      <Upload className="mx-auto h-12 w-12 text-slate-400 mb-4" />
                                      <div className="space-y-2">
                                        <p className="text-sm text-slate-600">
                                          참고할 광고 이미지를 업로드해주세요
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          JPG, PNG 파일 (최대 10MB)
                                        </p>
                                      </div>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageUpload}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                      />
                                    </div>
                                  ) : (
                                    <div className="relative">
                                      <img
                                        src={referenceImagePreview}
                                        alt="Reference"
                                        className="w-full h-48 object-contain bg-slate-50 rounded-lg border"
                                      />
                                      <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="absolute top-2 right-2"
                                        onClick={removeReferenceImage}
                                      >
                                        <X className="h-4 w-4" />
                                      </Button>
                                      <div className="mt-2 p-2 bg-slate-50 rounded text-xs text-slate-600">
                                        업로드된 파일: {referenceImage?.name}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="headline"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>메인 헤드라인 (선택사항)</FormLabel>
                                <FormControl>
                                  <Input placeholder="원하는 헤드라인" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="ctaText"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>CTA 텍스트 (선택사항)</FormLabel>
                                <FormControl>
                                  <Input placeholder="지금 문의하기" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="targetKeywords"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>타겟 키워드 (선택사항)</FormLabel>
                                <FormControl>
                                  <Input placeholder="스피치, 발표, 면접" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="tone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>톤앤매너</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="톤 선택" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="professional">전문적이고 신뢰감 있는</SelectItem>
                                    <SelectItem value="friendly">친근하고 따뜻한</SelectItem>
                                    <SelectItem value="urgent">긴급하고 임팩트 있는</SelectItem>
                                    <SelectItem value="informative">정보성 위주</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <Button
                          type="submit"
                          className="w-full"
                          disabled={generateAdMutation.isPending}
                        >
                          {generateAdMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              생성 중...
                            </>
                          ) : (
                            <>
                              <Sparkles className="mr-2 h-4 w-4" />
                              광고 소재 생성
                            </>
                          )}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
                {adResult ? (
                  <div className="space-y-6">
                    {/* Preview Card */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <FileText className="mr-2" />
                          광고 미리보기
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="bg-slate-50 rounded-lg p-4 mb-4">
                          <pre className="whitespace-pre-wrap text-sm">{adResult.preview}</pre>
                        </div>
                        <Button onClick={() => copyToClipboard(adResult.preview)}>
                          <Copy className="mr-2 h-4 w-4" />
                          전체 복사
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Individual Components */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>텍스트 요소</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <label className="text-sm font-medium text-slate-600">헤드라인</label>
                            <div className="bg-slate-50 rounded p-3 mt-1 flex items-center justify-between">
                              <span className="text-sm">{adResult.textContent.headline}</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => copyToClipboard(adResult.textContent.headline)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          {adResult.textContent.title && (
                            <div>
                              <label className="text-sm font-medium text-slate-600">제목</label>
                              <div className="bg-slate-50 rounded p-3 mt-1 flex items-center justify-between">
                                <span className="text-sm">{adResult.textContent.title}</span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => copyToClipboard(adResult.textContent.title)}
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="text-sm font-medium text-slate-600">본문</label>
                            <div className="bg-slate-50 rounded p-3 mt-1 flex items-start justify-between">
                              <span className="text-sm flex-1">{adResult.textContent.bodyText}</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => copyToClipboard(adResult.textContent.bodyText)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          <div>
                            <label className="text-sm font-medium text-slate-600">CTA</label>
                            <div className="bg-slate-50 rounded p-3 mt-1 flex items-center justify-between">
                              <span className="text-sm">{adResult.textContent.ctaText}</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => copyToClipboard(adResult.textContent.ctaText)}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>

                          <div>
                            <label className="text-sm font-medium text-slate-600">해시태그</label>
                            <div className="flex flex-wrap gap-1 mt-2">
                              {adResult.textContent.hashtags.map((hashtag, index) => (
                                <Badge key={index} variant="secondary" className="cursor-pointer"
                                       onClick={() => copyToClipboard(hashtag)}>
                                  {hashtag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {adResult.imageUrl && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center">
                              <Image className="mr-2" />
                              생성된 이미지
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-4">
                              <img
                                src={adResult.imageUrl}
                                alt="Generated advertisement"
                                className="w-full rounded-lg border"
                              />
                              <Button
                                onClick={() => window.open(adResult.imageUrl, '_blank')}
                                className="w-full"
                              >
                                <Download className="mr-2 h-4 w-4" />
                                이미지 다운로드
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}