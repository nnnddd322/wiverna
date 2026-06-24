import { supabase } from '../lib/supabase';
import { supabaseQuery } from '../lib/supabaseQuery';
import { Database } from '../lib/database.types';

type Test = Database['public']['Tables']['tests']['Row'];

export interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

export const testService = {
  async getTestByLectureId(lectureId: string) {
    return supabaseQuery(
      supabase.from('tests').select('*').eq('lecture_id', lectureId).maybeSingle()
    ) as Promise<Test | null>;
  },

  async createTest(lectureId: string, questions: Question[]) {
    return supabaseQuery(
      supabase.from('tests')
        .insert({ lecture_id: lectureId, questions: questions as any })
        .select()
        .single()
    ) as Promise<Test>;
  },

  async updateTest(id: string, questions: Question[]) {
    return supabaseQuery(
      supabase.from('tests')
        .update({ questions: questions as any })
        .eq('id', id)
        .select()
        .single()
    ) as Promise<Test>;
  },

  async deleteTest(id: string) {
    const { error } = await supabase.from('tests').delete().eq('id', id);
    if (error) throw error;
  },

  checkAnswers(questions: Question[], userAnswers: Record<string, number>) {
    let correctCount = 0;
    const results: Record<string, boolean> = {};

    questions.forEach((question) => {
      const userAnswer = userAnswers[question.id];
      const isCorrect = userAnswer === question.correctAnswer;
      results[question.id] = isCorrect;
      if (isCorrect) correctCount++;
    });

    const score = Math.round((correctCount / questions.length) * 100);

    return {
      score,
      correctCount,
      totalQuestions: questions.length,
      results,
    };
  },
};
