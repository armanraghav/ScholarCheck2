import re
import unicodedata
from typing import Optional, Dict, List, Any

class TextProcessor:
    """Utility class for text processing and cleaning"""
    
    def __init__(self):
        """Initialize text processor"""
        pass
    
    def clean_text(self, text: str) -> str:
        """
        Clean and normalize text for analysis
        
        Args:
            text: Raw text to clean
            
        Returns:
            Cleaned text
        """
        if not text:
            return ""
        
        # Normalize Unicode characters
        text = unicodedata.normalize('NFKD', text)
        
        # Remove or replace special characters
        text = re.sub(r'[\u200B-\u200D\uFEFF]', '', text)  # Remove zero-width characters
        text = re.sub(r'[\u00A0]', ' ', text)  # Replace non-breaking spaces
        
        # Clean up whitespace
        text = re.sub(r'\s+', ' ', text)  # Replace multiple whitespace with single space
        text = re.sub(r'\n\s*\n\s*\n+', '\n\n', text)  # Limit consecutive line breaks
        
        # Remove excessive punctuation
        text = re.sub(r'[!]{2,}', '!', text)  # Multiple exclamation marks
        text = re.sub(r'[?]{2,}', '?', text)  # Multiple question marks
        text = re.sub(r'[.]{3,}', '...', text)  # Multiple periods (keep ellipsis)
        
        return text.strip()
    
    def extract_sentences(self, text: str) -> list:
        """
        Extract sentences from text
        
        Args:
            text: Text to process
            
        Returns:
            List of sentences
        """
        if not text:
            return []
        
        # Split on sentence-ending punctuation
        sentences = re.split(r'[.!?]+', text)
        
        # Clean and filter sentences
        sentences = [s.strip() for s in sentences if s.strip()]
        
        return sentences
    
    def extract_paragraphs(self, text: str) -> list:
        """
        Extract paragraphs from text
        
        Args:
            text: Text to process
            
        Returns:
            List of paragraphs
        """
        if not text:
            return []
        
        # Split on double line breaks
        paragraphs = re.split(r'\n\s*\n', text)
        
        # Clean paragraphs
        paragraphs = [p.strip() for p in paragraphs if p.strip()]
        
        return paragraphs
    
    def count_words(self, text: str) -> int:
        """
        Count words in text
        
        Args:
            text: Text to count
            
        Returns:
            Number of words
        """
        if not text:
            return 0
        
        # Split on whitespace and filter empty strings
        words = [word for word in text.split() if word.strip()]
        return len(words)
    
    def count_characters(self, text: str, include_spaces: bool = True) -> int:
        """
        Count characters in text
        
        Args:
            text: Text to count
            include_spaces: Whether to include spaces in count
            
        Returns:
            Number of characters
        """
        if not text:
            return 0
        
        if include_spaces:
            return len(text)
        else:
            return len(text.replace(' ', ''))
    
    def count_sentences(self, text: str) -> int:
        """
        Count sentences in text
        
        Args:
            text: Text to count
            
        Returns:
            Number of sentences
        """
        if not text:
            return 0
        
        # Count sentence-ending punctuation
        sentences = self.extract_sentences(text)
        return len(sentences)
    
    def get_text_statistics(self, text: str) -> dict:
        """
        Get comprehensive text statistics
        
        Args:
            text: Text to analyze
            
        Returns:
            Dictionary with text statistics
        """
        if not text:
            return {
                'characters': 0,
                'characters_no_spaces': 0,
                'words': 0,
                'sentences': 0,
                'paragraphs': 0,
                'avg_words_per_sentence': 0,
                'avg_characters_per_word': 0
            }
        
        words = self.count_words(text)
        sentences = self.count_sentences(text)
        paragraphs = len(self.extract_paragraphs(text))
        characters = self.count_characters(text)
        characters_no_spaces = self.count_characters(text, include_spaces=False)
        
        avg_words_per_sentence = words / sentences if sentences > 0 else 0
        avg_characters_per_word = characters_no_spaces / words if words > 0 else 0
        
        return {
            'characters': characters,
            'characters_no_spaces': characters_no_spaces,
            'words': words,
            'sentences': sentences,
            'paragraphs': paragraphs,
            'avg_words_per_sentence': round(avg_words_per_sentence, 2),
            'avg_characters_per_word': round(avg_characters_per_word, 2)
        }
    
    def remove_citations(self, text: str) -> str:
        """
        Remove citations from text
        
        Args:
            text: Text to process
            
        Returns:
            Text with citations removed
        """
        if not text:
            return ""
        
        # Remove parenthetical citations
        text = re.sub(r'\([^)]*\)', '', text)
        
        # Remove bracketed citations
        text = re.sub(r'\[[^\]]*\]', '', text)
        
        # Remove footnote citations
        text = re.sub(r'\d+', '', text)
        
        # Clean up extra spaces
        text = re.sub(r'\s+', ' ', text)
        
        return text.strip()
    
    def extract_citations(self, text: str) -> list:
        """
        Extract citations from text
        
        Args:
            text: Text to process
            
        Returns:
            List of citations found
        """
        if not text:
            return []
        
        citations = []
        
        # Find parenthetical citations
        parenthetical = re.findall(r'\(([^)]+)\)', text)
        citations.extend(parenthetical)
        
        # Find bracketed citations
        bracketed = re.findall(r'\[([^\]]+)\]', text)
        citations.extend(bracketed)
        
        return citations
    
    def normalize_whitespace(self, text: str) -> str:
        """
        Normalize whitespace in text
        
        Args:
            text: Text to normalize
            
        Returns:
            Text with normalized whitespace
        """
        if not text:
            return ""
        
        # Replace multiple spaces with single space
        text = re.sub(r' +', ' ', text)
        
        # Replace multiple line breaks with double line break
        text = re.sub(r'\n\s*\n\s*\n+', '\n\n', text)
        
        # Remove trailing whitespace from lines
        lines = text.split('\n')
        lines = [line.rstrip() for line in lines]
        
        return '\n'.join(lines)
    
    def detect_language(self, text: str) -> str:
        """
        Simple language detection based on common words
        
        Args:
            text: Text to analyze
            
        Returns:
            Detected language code
        """
        if not text:
            return "unknown"
        
        text_lower = text.lower()
        
        # English indicators
        english_words = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by']
        english_count = sum(1 for word in english_words if word in text_lower)
        
        # Spanish indicators
        spanish_words = ['el', 'la', 'de', 'que', 'y', 'en', 'un', 'es', 'se', 'no', 'te', 'lo']
        spanish_count = sum(1 for word in spanish_words if word in text_lower)
        
        # French indicators
        french_words = ['le', 'de', 'et', 'à', 'un', 'il', 'être', 'et', 'en', 'avoir', 'que', 'pour']
        french_count = sum(1 for word in french_words if word in text_lower)
        
        # German indicators
        german_words = ['der', 'die', 'und', 'in', 'den', 'von', 'zu', 'das', 'mit', 'sich', 'des', 'auf']
        german_count = sum(1 for word in german_words if word in text_lower)
        
        # Determine language based on word counts
        counts = {
            'en': english_count,
            'es': spanish_count,
            'fr': french_count,
            'de': german_count
        }
        
        if counts['en'] > max(counts['es'], counts['fr'], counts['de']):
            return 'en'
        elif counts['es'] > max(counts['fr'], counts['de']):
            return 'es'
        elif counts['fr'] > counts['de']:
            return 'fr'
        elif counts['de'] > 0:
            return 'de'
        else:
            return 'en'  # Default to English
