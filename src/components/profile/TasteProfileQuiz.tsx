'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';

interface TastePreferences {
  spiceLevel: 'mild' | 'medium' | 'spicy' | 'extra-spicy';
  texturePreference: 'crunchy' | 'soft' | 'mixed';
  dietaryRestrictions: string[];
  favoriteCategories: string[];
}

interface QuizStep {
  id: string;
  title: string;
  question: string;
  options: Array<{
    value: string;
    label: string;
    emoji: string;
    description?: string;
  }>;
  type: 'single' | 'multiple';
}

const quizSteps: QuizStep[] = [
  {
    id: 'spiceLevel',
    title: 'Spice Tolerance',
    question: 'How much spice can you handle?',
    type: 'single',
    options: [
      { value: 'mild', label: 'Mild', emoji: '🥛', description: 'I prefer gentle flavors' },
      { value: 'medium', label: 'Medium', emoji: '🌶️', description: 'Some heat is nice' },
      { value: 'spicy', label: 'Spicy', emoji: '🔥', description: 'Bring on the heat!' },
      { value: 'extra-spicy', label: 'Extra Spicy', emoji: '🌋', description: 'The spicier, the better!' },
    ],
  },
  {
    id: 'texturePreference',
    title: 'Texture Preference',
    question: 'What texture do you enjoy most?',
    type: 'single',
    options: [
      { value: 'crunchy', label: 'Crunchy', emoji: '🥨', description: 'Love that satisfying crunch' },
      { value: 'soft', label: 'Soft', emoji: '🍞', description: 'Prefer smooth, soft textures' },
      { value: 'mixed', label: 'Mixed', emoji: '🥗', description: 'Variety is the spice of life' },
    ],
  },
  {
    id: 'dietaryRestrictions',
    title: 'Dietary Preferences',
    question: 'Any dietary restrictions or preferences?',
    type: 'multiple',
    options: [
      { value: 'vegetarian', label: 'Vegetarian', emoji: '🥬' },
      { value: 'vegan', label: 'Vegan', emoji: '🌱' },
      { value: 'jain', label: 'Jain', emoji: '🙏' },
      { value: 'no-onion-garlic', label: 'No Onion/Garlic', emoji: '🚫' },
      { value: 'gluten-free', label: 'Gluten Free', emoji: '🌾' },
      { value: 'none', label: 'No Restrictions', emoji: '🍽️' },
    ],
  },
  {
    id: 'favoriteCategories',
    title: 'Favorite Food Types',
    question: 'Which Gujarati food categories do you love?',
    type: 'multiple',
    options: [
      { value: 'dhokla', label: 'Dhokla & Khaman', emoji: '🟡' },
      { value: 'fafda-jalebi', label: 'Fafda & Jalebi', emoji: '🟠' },
      { value: 'thali', label: 'Traditional Thali', emoji: '🍛' },
      { value: 'street-chaat', label: 'Street Chaat', emoji: '🥘' },
      { value: 'sweets', label: 'Gujarati Sweets', emoji: '🍬' },
      { value: 'snacks', label: 'Farsan & Snacks', emoji: '🥜' },
    ],
  },
];

interface TasteProfileQuizProps {
  onComplete: (preferences: TastePreferences) => void;
  onCancel: () => void;
}

export function TasteProfileQuiz({ onComplete, onCancel }: TasteProfileQuizProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});

  const handleAnswer = (stepId: string, value: string | string[], type: 'single' | 'multiple') => {
    if (type === 'single') {
      setAnswers(prev => ({ ...prev, [stepId]: value }));
    } else {
      const currentValues = (answers[stepId] as string[]) || [];
      const newValues = Array.isArray(value) ? value : [value];
      
      // Toggle selection for multiple choice
      const updatedValues = currentValues.includes(newValues[0])
        ? currentValues.filter(v => v !== newValues[0])
        : [...currentValues, newValues[0]];
      
      setAnswers(prev => ({ ...prev, [stepId]: updatedValues }));
    }
  };

  const handleNext = () => {
    if (currentStep < quizSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Complete the quiz
      const preferences: TastePreferences = {
        spiceLevel: answers.spiceLevel as TastePreferences['spiceLevel'],
        texturePreference: answers.texturePreference as TastePreferences['texturePreference'],
        dietaryRestrictions: answers.dietaryRestrictions as string[] || [],
        favoriteCategories: answers.favoriteCategories as string[] || [],
      };
      onComplete(preferences);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const currentQuizStep = quizSteps[currentStep];
  const isAnswered = answers[currentQuizStep.id] && 
    (currentQuizStep.type === 'single' 
      ? answers[currentQuizStep.id] 
      : (answers[currentQuizStep.id] as string[]).length > 0
    );

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Taste Profile Setup</h2>
            <p className="text-muted">Step {currentStep + 1} of {quizSteps.length}</p>
          </div>
          <button
            onClick={onCancel}
            className="text-muted hover:text-foreground transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-xs text-muted mb-2">
            <span>Progress</span>
            <span>{Math.round(((currentStep + 1) / quizSteps.length) * 100)}%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-2">
            <motion.div
              className="bg-accent rounded-full h-2"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStep + 1) / quizSteps.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <h3 className="text-xl font-semibold text-foreground mb-2">
              {currentQuizStep.title}
            </h3>
            <p className="text-muted mb-6">{currentQuizStep.question}</p>

            {/* Options */}
            <div className="space-y-3 mb-8">
              {currentQuizStep.options.map((option) => {
                const isSelected = currentQuizStep.type === 'single'
                  ? answers[currentQuizStep.id] === option.value
                  : (answers[currentQuizStep.id] as string[] || []).includes(option.value);

                return (
                  <motion.button
                    key={option.value}
                    className={`w-full p-4 rounded-xl border-2 transition-all duration-200 text-left ${
                      isSelected
                        ? 'border-accent bg-accent/20 text-foreground'
                        : 'border-white/20 bg-white/5 text-muted hover:border-accent/50 hover:bg-white/10'
                    }`}
                    onClick={() => handleAnswer(currentQuizStep.id, option.value, currentQuizStep.type)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{option.emoji}</span>
                      <div>
                        <div className="font-medium">{option.label}</div>
                        {option.description && (
                          <div className="text-sm opacity-75">{option.description}</div>
                        )}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between">
          <Button
            variant="glass"
            onClick={handlePrevious}
            disabled={currentStep === 0}
          >
            Previous
          </Button>
          
          <Button
            variant="primary"
            onClick={handleNext}
            disabled={!isAnswered}
          >
            {currentStep === quizSteps.length - 1 ? 'Complete Setup' : 'Next'}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}