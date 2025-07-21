import { useState } from "react";
import { Upload, X, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface UploadedFile {
  filename: string;
  size: number;
  content: string;
}

interface PdfUploadProps {
  onContentExtracted: (content: string) => void;
}

export default function PdfUpload({ onContentExtracted }: PdfUploadProps) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (files.length === 0) return;

    setIsUploading(true);

    try {
      for (const file of files) {
        if (file.type === 'application/pdf') {
          const formData = new FormData();
          formData.append('pdf', file);

          const response = await fetch('/api/pdf/upload', {
            method: 'POST',
            body: formData
          });
          
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          
          const fileInfo: UploadedFile = await response.json();
          
          setUploadedFiles(prev => [...prev, fileInfo]);
          onContentExtracted(fileInfo.content);
        } else {
          toast({
            title: "PDF 파일만 업로드 가능합니다",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('PDF upload error:', error);
      toast({
        title: "PDF 업로드 중 오류가 발생했습니다",
        description: error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <FileText className="mr-3 text-primary" size={20} />
          참고자료 업로드
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-primary/40 transition-colors">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
              <Upload className="text-2xl text-slate-500" size={32} />
            </div>
            <div>
              <p className="text-lg font-medium text-slate-700">PDF 파일을 드래그하거나 클릭하여 업로드</p>
              <p className="text-sm text-slate-500 mt-2">최대 10MB까지 업로드 가능</p>
            </div>
            <Button 
              variant="default"
              disabled={isUploading}
              onClick={() => document.getElementById('pdf-upload')?.click()}
            >
              {isUploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  업로드 중...
                </>
              ) : (
                "파일 선택"
              )}
            </Button>
            <input
              id="pdf-upload"
              type="file"
              accept=".pdf"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* Uploaded Files List */}
          {uploadedFiles.length > 0 && (
            <div className="mt-6 space-y-2">
              {uploadedFiles.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <FileText className="text-red-500" size={16} />
                    <span className="text-sm font-medium text-slate-700">{file.filename}</span>
                    <span className="text-xs text-slate-500">{formatFileSize(file.size)}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <X size={16} />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
