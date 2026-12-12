import type { Question } from '../types/quiz';

interface QuestionBodyProps {
  question: Question;
}

export function QuestionBody({ question }: QuestionBodyProps) {
  return (
    <div className="space-y-4">
      <p className="text-base sm:text-[17px] leading-relaxed font-medium text-slate-900 whitespace-pre-line">
        {question.text}
      </p>

      {question.matchTable && question.matchTable.rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50/70">
          <table className="w-full text-left border-collapse text-sm sm:text-[15px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/80">
                <th className="py-2.5 px-4 font-semibold text-slate-800 w-1/2 border-r border-slate-200">
                  {question.matchTable.leftHeader}
                </th>
                <th className="py-2.5 px-4 font-semibold text-slate-800 w-1/2">
                  {question.matchTable.rightHeader}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {question.matchTable.rows.map((row, idx) => (
                <tr key={idx} className="bg-white">
                  <td className="py-2.5 px-4 text-slate-800 border-r border-slate-200 align-top">
                    {row.left}
                  </td>
                  <td className="py-2.5 px-4 text-slate-800 align-top">
                    {row.right}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
