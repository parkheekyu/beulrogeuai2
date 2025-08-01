import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, FileText, Upload, Tag } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Reference, ReferenceFormData } from '@/lib/types';

const CATEGORIES = [
  { value: 'speech', label: '스피치' },
  { value: 'voice', label: '보이스' },
  { value: 'interview', label: '면접' },
  { value: 'successCase', label: '성공사례' },
  { value: 'speechTips', label: '스피치학원 팁' },
];

export default function ReferenceManager() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRef, setEditingRef] = useState<Reference | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [uploadType, setUploadType] = useState<'text' | 'pdf'>('text');
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: references, isLoading } = useQuery({
    queryKey: ['/api/references', selectedCategory],
    queryFn: async () => {
      const response = await fetch(`/api/references${selectedCategory ? `?category=${selectedCategory}` : ''}`);
      if (!response.ok) {
        throw new Error('Failed to fetch references');
      }
      return response.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ReferenceFormData) => {
      const response = await fetch('/api/references', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create reference');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/references'] });
      setIsDialogOpen(false);
      toast({
        title: "레퍼런스가 저장되었습니다",
        description: "새로운 레퍼런스가 성공적으로 추가되었습니다.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "저장 실패",
        description: error.message || "레퍼런스 저장 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<ReferenceFormData> }) => {
      const response = await fetch(`/api/references/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update reference');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/references'] });
      setEditingRef(null);
      setIsDialogOpen(false);
      toast({
        title: "레퍼런스가 수정되었습니다",
        description: "레퍼런스가 성공적으로 업데이트되었습니다.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "수정 실패",
        description: error.message || "레퍼런스 수정 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/references/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete reference');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/references'] });
      toast({
        title: "레퍼런스가 삭제되었습니다",
        description: "레퍼런스가 성공적으로 삭제되었습니다.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "삭제 실패",
        description: error.message || "레퍼런스 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    },
  });

  const handlePdfUpload = async (file: File, formData: FormData) => {
    setIsUploading(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append('pdf', file);
      
      const response = await fetch('/api/pdf/upload', {
        method: 'POST',
        body: uploadFormData,
      });
      
      if (!response.ok) {
        throw new Error('PDF 업로드에 실패했습니다');
      }
      
      const pdfData = await response.json();
      
      // PDF 업로드 후 레퍼런스 생성
      const referenceData: ReferenceFormData = {
        title: formData.get('title') as string,
        category: formData.get('category') as string,
        type: 'pdf',
        content: pdfData.content,
        tags: formData.get('tags') as string || undefined,
        description: formData.get('description') as string || undefined,
      };

      if (editingRef) {
        updateMutation.mutate({ id: editingRef.id, data: referenceData });
      } else {
        createMutation.mutate(referenceData);
      }
    } catch (error) {
      toast({
        title: "PDF 업로드 실패",
        description: error instanceof Error ? error.message : "PDF 처리 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = (formData: FormData) => {
    const pdfFile = formData.get('pdfFile') as File;
    
    if (uploadType === 'pdf' && pdfFile && pdfFile.size > 0) {
      handlePdfUpload(pdfFile, formData);
      return;
    }

    const referenceData: ReferenceFormData = {
      title: formData.get('title') as string,
      category: formData.get('category') as string,
      type: uploadType,
      content: formData.get('content') as string || undefined,
      tags: formData.get('tags') as string || undefined,
      description: formData.get('description') as string || undefined,
    };

    if (editingRef) {
      updateMutation.mutate({ id: editingRef.id, data: referenceData });
    } else {
      createMutation.mutate(referenceData);
    }
  };

  const openDialog = (ref?: Reference) => {
    setEditingRef(ref || null);
    setUploadType(ref?.type || 'text');
    setIsUploading(false);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setEditingRef(null);
    setUploadType('text');
    setIsUploading(false);
    setIsDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">레퍼런스 저장소</h2>
          <p className="text-muted-foreground">
            카테고리별로 참고 자료를 저장하고 칼럼 생성에 활용하세요
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => openDialog()}>
              <Plus className="w-4 h-4 mr-2" />
              새 레퍼런스 추가
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingRef ? '레퍼런스 수정' : '새 레퍼런스 추가'}
              </DialogTitle>
              <DialogDescription>
                칼럼 생성에 활용할 참고 자료를 추가하세요
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                handleSubmit(formData);
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">제목</Label>
                  <Input
                    id="title"
                    name="title"
                    defaultValue={editingRef?.title || ''}
                    placeholder="레퍼런스 제목을 입력하세요"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">카테고리</Label>
                  <Select name="category" defaultValue={editingRef?.category || ''} required>
                    <SelectTrigger>
                      <SelectValue placeholder="카테고리 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">타입</Label>
                  <Select 
                    name="type" 
                    value={uploadType}
                    onValueChange={(value) => setUploadType(value as 'text' | 'pdf')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="타입 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">텍스트</SelectItem>
                      <SelectItem value="pdf">PDF 파일</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tags">태그</Label>
                  <Input
                    id="tags"
                    name="tags"
                    defaultValue={editingRef?.tags || ''}
                    placeholder="쉼표로 구분된 태그"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">설명</Label>
                <Input
                  id="description"
                  name="description"
                  defaultValue={editingRef?.description || ''}
                  placeholder="간단한 설명을 입력하세요"
                />
              </div>
              {uploadType === 'pdf' && (
                <div className="space-y-2 border-l-4 border-blue-500 pl-4 bg-blue-50 dark:bg-blue-950 p-3 rounded">
                  <Label htmlFor="pdfFile" className="text-blue-700 dark:text-blue-300 font-medium">
                    📄 PDF 파일 업로드
                  </Label>
                  <Input
                    id="pdfFile"
                    name="pdfFile"
                    type="file"
                    accept=".pdf"
                    className="cursor-pointer border-blue-300 dark:border-blue-700"
                    required={!editingRef}
                  />
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    PDF 파일을 업로드하면 자동으로 텍스트가 추출되어 칼럼 생성 시 AI가 참조합니다 (최대 200MB)
                  </p>
                </div>
              )}
              
              {uploadType !== 'pdf' && (
                <div className="text-sm text-muted-foreground bg-gray-50 dark:bg-gray-900 p-3 rounded">
                  💡 PDF 파일을 업로드하려면 위에서 타입을 "PDF 파일"로 선택하세요
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="content">
                  {uploadType === 'pdf' ? '추가 내용 (선택사항)' : '내용'}
                </Label>
                <Textarea
                  id="content"
                  name="content"
                  defaultValue={editingRef?.content || ''}
                  placeholder={
                    uploadType === 'pdf' 
                      ? "PDF 외 추가로 포함할 내용이 있다면 입력하세요" 
                      : "레퍼런스 내용을 입력하세요"
                  }
                  rows={uploadType === 'pdf' ? 4 : 8}
                  className={uploadType === 'pdf' ? "min-h-[100px]" : "min-h-[200px]"}
                  required={uploadType === 'text'}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={closeDialog}>
                  취소
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending || isUploading}>
                  {isUploading ? (
                    <>
                      <Upload className="w-4 h-4 mr-2 animate-spin" />
                      업로드 중...
                    </>
                  ) : (
                    editingRef ? '수정' : '저장'
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* 카테고리 필터 */}
      <div className="flex items-center space-x-2">
        <Label>카테고리 필터:</Label>
        <Select value={selectedCategory || 'all'} onValueChange={(value) => setSelectedCategory(value === 'all' ? '' : value)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="전체 카테고리" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 레퍼런스 목록 */}
      <div className="grid gap-4">
        {isLoading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-muted-foreground">레퍼런스를 불러오는 중...</p>
          </div>
        ) : !references || references.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-8">
              <FileText className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">
                저장된 레퍼런스가 없습니다.<br />
                새 레퍼런스를 추가해보세요.
              </p>
            </CardContent>
          </Card>
        ) : (
          references.map((ref: Reference) => (
            <Card key={ref.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{ref.title}</CardTitle>
                    <CardDescription>{ref.description}</CardDescription>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={ref.type === 'pdf' ? 'secondary' : 'outline'}>
                      {ref.type === 'pdf' ? 'PDF' : '텍스트'}
                    </Badge>
                    <Badge variant="outline">
                      {CATEGORIES.find(cat => cat.value === ref.category)?.label || ref.category}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {ref.content && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-3">
                    {ref.content}
                  </p>
                )}
                {ref.tags && (
                  <div className="flex items-center space-x-1 mb-3">
                    <Tag className="w-3 h-3 text-muted-foreground" />
                    <div className="flex flex-wrap gap-1">
                      {ref.tags.split(',').map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag.trim()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {new Date(ref.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openDialog(ref)}
                    >
                      <Edit className="w-3 h-3 mr-1" />
                      수정
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate(ref.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-3 h-3 mr-1" />
                      삭제
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}