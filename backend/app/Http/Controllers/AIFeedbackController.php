<?php

namespace App\Http\Controllers;

use App\Models\AIFeedback;
use Illuminate\Http\Request;

class AIFeedbackController extends Controller
{
    public function store(Request $request)
    {
        $validated = $request->validate([
            'feedback_type' => 'required|in:lead_score,proposal,delay_prediction',
            'subject_type' => 'required|string|max:100',
            'subject_id' => 'required|integer',
            'rating' => 'nullable|integer|min:1|max:5',
            'prediction_value' => 'nullable|string',
            'actual_outcome' => 'nullable|string',
            'confidence_score' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string',
        ]);

        $validated['user_id'] = auth()->id();
        $validated['created_at'] = now();

        $feedback = AIFeedback::create($validated);

        return response()->json(['data' => $feedback], 201);
    }

    public function metrics(Request $request)
    {
        $feedbackType = $request->input('feedback_type');

        $query = AIFeedback::query();

        if ($feedbackType) {
            $query->where('feedback_type', $feedbackType);
        }

        $totalFeedback = (clone $query)->count();

        $positiveCount = (clone $query)->where('rating', '>=', 4)->count();
        $negativeCount = (clone $query)->where('rating', '<=', 2)->count();

        $averageRating = (clone $query)->whereNotNull('rating')->avg('rating');

        $accuracyData = (clone $query)
            ->whereNotNull('actual_outcome')
            ->whereNotNull('prediction_value')
            ->get(['prediction_value', 'actual_outcome'])
            ->map(function ($item) {
                return [
                    'predicted' => $item->prediction_value,
                    'actual' => $item->actual_outcome,
                    'match' => $item->prediction_value == $item->actual_outcome,
                ];
            });

        $accuracy = $accuracyData->count() > 0
            ? ($accuracyData->where('match', true)->count() / $accuracyData->count()) * 100
            : null;

        return response()->json([
            'data' => [
                'total_feedback' => $totalFeedback,
                'positive_count' => $positiveCount,
                'negative_count' => $negativeCount,
                'average_rating' => $averageRating !== null ? round((float) $averageRating, 2) : null,
                'accuracy_percentage' => $accuracy !== null ? round($accuracy, 2) : null,
                'feedback_type' => $feedbackType,
            ],
        ]);
    }

    public function recordActualOutcome(Request $request)
    {
        $validated = $request->validate([
            'feedback_id' => 'required|exists:ai_feedback,id',
            'actual_outcome' => 'required|string',
        ]);

        $feedback = AIFeedback::findOrFail($validated['feedback_id']);
        $feedback->update(['actual_outcome' => $validated['actual_outcome']]);

        return response()->json(['data' => $feedback]);
    }
}
