import re
import textstat
from typing import Dict, List, Any
import logging

logger = logging.getLogger(__name__)

class ReadabilityAnalyzer:
    def __init__(self):
        """Initialize readability analyzer"""
        self.textstat = textstat
        logger.info("Readability analyzer initialized")
    
    def analyze(self, text: str, options: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Analyze text readability
        
        Args:
            text: Text to analyze
            options: Analysis options
            
        Returns:
            Dictionary containing readability analysis results
        """
        try:
            # Clean text for analysis
            cleaned_text = self._clean_text(text)
            
            if len(cleaned_text) < 50:
                return self._get_minimal_results()
            
            # Calculate readability metrics
            flesch_reading_ease = self.textstat.flesch_reading_ease(cleaned_text)
            flesch_kincaid_grade = self.textstat.flesch_kincaid_grade(cleaned_text)
            gunning_fog_index = self.textstat.gunning_fog(cleaned_text)
            smog_index = self.textstat.smog_index(cleaned_text)
            
            # Calculate additional metrics
            avg_sentence_length = self._calculate_avg_sentence_length(cleaned_text)
            avg_syllables_per_word = self._calculate_avg_syllables_per_word(cleaned_text)
            complex_words_percentage = self._calculate_complex_words_percentage(cleaned_text)
            
            # Determine readability level
            readability_level = self._determine_readability_level(flesch_reading_ease)
            
            # Generate recommendations
            recommendations = self._generate_recommendations(
                flesch_reading_ease,
                avg_sentence_length,
                complex_words_percentage,
                gunning_fog_index
            )
            
            # Calculate overall readability score (0-100, higher is better)
            readability_score = self._calculate_readability_score(
                flesch_reading_ease,
                avg_sentence_length,
                complex_words_percentage
            )
            
            return {
                "score": round(readability_score),
                "analysis": {
                    "fleschReadingEase": round(flesch_reading_ease, 2),
                    "fleschKincaidGrade": round(flesch_kincaid_grade, 2),
                    "gunningFogIndex": round(gunning_fog_index, 2),
                    "smogIndex": round(smog_index, 2),
                    "averageSentenceLength": round(avg_sentence_length, 2),
                    "averageSyllablesPerWord": round(avg_syllables_per_word, 2),
                    "complexWordsPercentage": round(complex_words_percentage, 2),
                    "readabilityLevel": readability_level,
                    "recommendations": recommendations
                }
            }
            
        except Exception as e:
            logger.error(f"Readability analysis error: {str(e)}")
            return self._get_fallback_results()
    
    def _clean_text(self, text: str) -> str:
        """Clean text for readability analysis"""
        # Remove citations and references
        text = re.sub(r'\([^)]*\)', '', text)  # Remove parenthetical citations
        text = re.sub(r'\[[^\]]*\]', '', text)  # Remove bracketed citations
        
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove URLs and emails
        text = re.sub(r'http[s]?://(?:[a-zA-Z]|[0-9]|[$-_@.&+]|[!*\\(\\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+', '', text)
        text = re.sub(r'\S+@\S+\.\S+', '', text)
        
        return text.strip()
    
    def _calculate_avg_sentence_length(self, text: str) -> float:
        """Calculate average sentence length in words"""
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        if not sentences:
            return 0.0
        
        total_words = sum(len(sentence.split()) for sentence in sentences)
        return total_words / len(sentences)
    
    def _calculate_avg_syllables_per_word(self, text: str) -> float:
        """Calculate average syllables per word"""
        words = text.split()
        if not words:
            return 0.0
        
        total_syllables = sum(self._count_syllables(word) for word in words)
        return total_syllables / len(words)
    
    def _count_syllables(self, word: str) -> int:
        """Count syllables in a word"""
        word = word.lower()
        # Remove punctuation
        word = re.sub(r'[^a-z]', '', word)
        
        if not word:
            return 0
        
        # Count vowel groups
        vowels = 'aeiouy'
        syllable_count = 0
        prev_was_vowel = False
        
        for char in word:
            is_vowel = char in vowels
            if is_vowel and not prev_was_vowel:
                syllable_count += 1
            prev_was_vowel = is_vowel
        
        # Handle silent 'e'
        if word.endswith('e') and syllable_count > 1:
            syllable_count -= 1
        
        # Every word has at least one syllable
        return max(1, syllable_count)
    
    def _calculate_complex_words_percentage(self, text: str) -> float:
        """Calculate percentage of complex words (3+ syllables)"""
        words = text.split()
        if not words:
            return 0.0
        
        complex_words = 0
        for word in words:
            if self._count_syllables(word) >= 3:
                complex_words += 1
        
        return (complex_words / len(words)) * 100
    
    def _determine_readability_level(self, flesch_score: float) -> str:
        """Determine readability level based on Flesch Reading Ease score"""
        if flesch_score >= 90:
            return "Very Easy"
        elif flesch_score >= 80:
            return "Easy"
        elif flesch_score >= 70:
            return "Fairly Easy"
        elif flesch_score >= 60:
            return "Standard"
        elif flesch_score >= 50:
            return "Fairly Difficult"
        elif flesch_score >= 30:
            return "Difficult"
        else:
            return "Very Difficult"
    
    def _generate_recommendations(self, flesch_score: float, avg_sentence_length: float, 
                                complex_words_percentage: float, gunning_fog: float) -> List[str]:
        """Generate readability improvement recommendations"""
        recommendations = []
        
        # Sentence length recommendations
        if avg_sentence_length > 20:
            recommendations.append("Consider breaking up long sentences (aim for 15-20 words per sentence)")
        elif avg_sentence_length < 10:
            recommendations.append("Some sentences may be too short - consider combining related ideas")
        
        # Vocabulary complexity recommendations
        if complex_words_percentage > 15:
            recommendations.append("Reduce use of complex words (aim for less than 15% complex words)")
        elif complex_words_percentage < 5:
            recommendations.append("Consider using more sophisticated vocabulary where appropriate")
        
        # Overall readability recommendations
        if flesch_score < 30:
            recommendations.append("Text is very difficult to read - simplify vocabulary and sentence structure")
        elif flesch_score < 50:
            recommendations.append("Text is quite difficult - consider making it more accessible")
        elif flesch_score > 80:
            recommendations.append("Text is very easy to read - may be too simple for academic writing")
        
        # Gunning Fog Index recommendations
        if gunning_fog > 16:
            recommendations.append("High Gunning Fog Index - simplify sentence structure and vocabulary")
        elif gunning_fog < 8:
            recommendations.append("Low Gunning Fog Index - consider adding complexity for academic rigor")
        
        # General recommendations
        if not recommendations:
            recommendations.append("Readability appears to be well-balanced for the target audience")
        
        # Add specific academic writing tips
        recommendations.extend([
            "Use active voice when possible for clearer communication",
            "Include transition words to improve flow between ideas",
            "Define technical terms on first use"
        ])
        
        return recommendations[:5]  # Limit to 5 recommendations
    
    def _calculate_readability_score(self, flesch_score: float, avg_sentence_length: float, 
                                   complex_words_percentage: float) -> float:
        """Calculate overall readability score (0-100)"""
        # Base score from Flesch Reading Ease (0-100)
        base_score = flesch_score
        
        # Adjust for sentence length (optimal: 15-20 words)
        sentence_penalty = 0
        if avg_sentence_length > 25:
            sentence_penalty = min(20, (avg_sentence_length - 25) * 2)
        elif avg_sentence_length < 8:
            sentence_penalty = min(15, (8 - avg_sentence_length) * 2)
        
        # Adjust for complex words (optimal: 10-15%)
        complexity_penalty = 0
        if complex_words_percentage > 20:
            complexity_penalty = min(15, (complex_words_percentage - 20) * 1.5)
        elif complex_words_percentage < 5:
            complexity_penalty = min(10, (5 - complex_words_percentage) * 2)
        
        # Calculate final score
        final_score = base_score - sentence_penalty - complexity_penalty
        
        # Ensure score is within bounds
        return max(0, min(100, final_score))
    
    def _get_minimal_results(self) -> Dict[str, Any]:
        """Return results for very short text"""
        return {
            "score": 75,
            "analysis": {
                "fleschReadingEase": 75.0,
                "fleschKincaidGrade": 8.0,
                "gunningFogIndex": 10.0,
                "smogIndex": 8.0,
                "averageSentenceLength": 15.0,
                "averageSyllablesPerWord": 1.5,
                "complexWordsPercentage": 10.0,
                "readabilityLevel": "Standard",
                "recommendations": ["Text is too short for meaningful readability analysis"]
            }
        }
    
    def _get_fallback_results(self) -> Dict[str, Any]:
        """Fallback results when readability analysis fails"""
        return {
            "score": 70,
            "analysis": {
                "fleschReadingEase": 70.0,
                "fleschKincaidGrade": 10.0,
                "gunningFogIndex": 12.0,
                "smogIndex": 10.0,
                "averageSentenceLength": 18.0,
                "averageSyllablesPerWord": 1.6,
                "complexWordsPercentage": 12.0,
                "readabilityLevel": "Standard",
                "recommendations": ["Readability analysis temporarily unavailable"]
            }
        }
