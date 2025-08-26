import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Save, FolderOpen, Trash2, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SavedColumnData } from "@shared/schema";

interface SaveDialogProps {
  columnData: any;
  onLoadData: (data: any) => void;
  children: React.ReactNode;
}

export default function SaveDialog({ columnData, onLoadData, children }: SaveDialogProps) {
  const [open, setOpen] = useState(false);
  const [saveName, setSaveName] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // 메인키워드를 기본 저장명으로 설정
  useEffect(() => {
    if (columnData?.mainKeyword && open) {
      setSaveName(columnData.mainKeyword);
    }
  }, [columnData?.mainKeyword, open]);

  // 저장된 데이터 목록 조회
  const { data: savedDataList = [], isLoading } = useQuery<SavedColumnData[]>({
    queryKey: ['/api/saved-column-data'],
    enabled: open
  });

  // 데이터 저장 mutation
  const saveDataMutation = useMutation({
    mutationFn: async ({ name, data }: { name: string; data: any }) => {
      return await apiRequest('/api/saved-column-data', 'POST', { name, columnData: data });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/saved-column-data'] });
      toast({
        title: "저장 완료",
        description: `"${saveName}" 이름으로 데이터가 저장되었습니다.`,
      });
      setSaveName("");
    },
    onError: (error) => {
      console.error('Save error:', error);
      toast({
        title: "저장 실패",
        description: "데이터 저장 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  });

  // 데이터 불러오기 mutation
  const loadDataMutation = useMutation({
    mutationFn: async (id: number): Promise<SavedColumnData> => {
      return await apiRequest(`/api/saved-column-data/${id}`, 'GET');
    },
    onSuccess: (data: SavedColumnData) => {
      onLoadData(data.columnData);
      setOpen(false);
      toast({
        title: "불러오기 완료",
        description: `"${data.name}" 데이터를 불러왔습니다.`,
      });
    },
    onError: (error) => {
      console.error('Load error:', error);
      toast({
        title: "불러오기 실패",
        description: "데이터를 불러오는 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  });

  // 데이터 삭제 mutation
  const deleteDataMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/saved-column-data/${id}`, 'DELETE');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/saved-column-data'] });
      toast({
        title: "삭제 완료",
        description: "저장된 데이터가 삭제되었습니다.",
      });
    },
    onError: (error) => {
      console.error('Delete error:', error);
      toast({
        title: "삭제 실패",
        description: "데이터 삭제 중 오류가 발생했습니다.",
        variant: "destructive",
      });
    }
  });

  const handleSave = () => {
    if (!saveName.trim()) {
      toast({
        title: "저장명 필요",
        description: "저장명을 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    if (!columnData?.mainKeyword) {
      toast({
        title: "데이터 없음",
        description: "저장할 데이터가 없습니다. 메인키워드를 입력해주세요.",
        variant: "destructive",
      });
      return;
    }

    saveDataMutation.mutate({ name: saveName.trim(), data: columnData });
  };

  const handleLoad = (data: SavedColumnData) => {
    loadDataMutation.mutate(data.id);
  };

  const handleDelete = (data: SavedColumnData) => {
    if (confirm(`"${data.name}" 데이터를 삭제하시겠습니까?`)) {
      deleteDataMutation.mutate(data.id);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Save className="w-5 h-5" />
            칼럼 데이터 저장/불러오기
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* 새로 저장하기 섹션 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">새로 저장하기</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="save-name">저장명</Label>
                <Input
                  id="save-name"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="메인키워드가 자동으로 입력됩니다"
                  data-testid="input-save-name"
                />
              </div>
              <Button 
                onClick={handleSave}
                disabled={saveDataMutation.isPending || !saveName.trim()}
                className="w-full"
                data-testid="button-save-data"
              >
                {saveDataMutation.isPending ? "저장 중..." : "저장하기"}
              </Button>
            </CardContent>
          </Card>

          {/* 저장된 데이터 목록 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <FolderOpen className="w-5 h-5" />
                저장된 데이터 ({savedDataList.length}개)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-4">
                  <div className="w-6 h-6 animate-spin mx-auto mb-2 border-2 border-blue-600 border-t-transparent rounded-full"></div>
                  <p className="text-sm text-slate-500">데이터를 불러오는 중...</p>
                </div>
              ) : (savedDataList as SavedColumnData[]).length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <FolderOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>저장된 데이터가 없습니다</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {(savedDataList as SavedColumnData[]).map((data: SavedColumnData) => (
                    <div
                      key={data.id}
                      className="border rounded-lg p-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-slate-800">{data.name}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span className="text-xs text-slate-500">
                              {formatDate(data.createdAt)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleLoad(data)}
                            disabled={loadDataMutation.isPending}
                            data-testid={`button-load-${data.id}`}
                          >
                            불러오기
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDelete(data)}
                            disabled={deleteDataMutation.isPending}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            data-testid={`button-delete-${data.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}