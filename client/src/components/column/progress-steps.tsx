import { CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ProgressStepsProps {
  currentStep: number;
}

const steps = [
  { id: 1, label: "정보 입력" },
  { id: 2, label: "AI 분석" },
  { id: 3, label: "칼럼 생성" },
];

export default function ProgressSteps({ currentStep }: ProgressStepsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <div className="w-5 h-5 mr-3 text-primary">✓</div>
          진행 단계
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {steps.map((step) => (
          <div
            key={step.id}
            className={`flex items-center space-x-3 p-3 rounded-lg ${
              currentStep >= step.id
                ? 'bg-primary/10 border border-primary/20'
                : 'bg-slate-50'
            }`}
          >
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
              currentStep >= step.id
                ? 'bg-primary text-white'
                : 'bg-slate-300 text-slate-600'
            }`}>
              {currentStep > step.id ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <span className="text-sm font-bold">{step.id}</span>
              )}
            </div>
            <span className={`font-medium ${
              currentStep >= step.id ? 'text-primary' : 'text-slate-600'
            }`}>
              {step.id}. {step.label}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
