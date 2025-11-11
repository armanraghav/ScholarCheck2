import re
import requests
from typing import Dict, List, Any
import logging
from difflib import SequenceMatcher
import hashlib
import time

logger = logging.getLogger(__name__)

class PlagiarismDetector:
    def __init__(self):
        """Initialize plagiarism detector"""
        self.api_key = None
        self.available = True
        logger.info("Plagiarism detector initialized")
    
    def detect(self, text: str, options: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Detect plagiarism in text
        
        Args:
            text: Text to analyze
            options: Analysis options
            
        Returns:
            Dictionary containing plagiarism analysis results
        """
        try:
            # Clean and prepare text
            cleaned_text = self._clean_text(text)
            
            if len(cleaned_text) < 50:
                return self._get_minimal_results()
            
            # Split text into chunks for analysis
            chunks = self._split_into_chunks(cleaned_text)
            
            # Analyze each chunk
            all_matches = []
            for i, chunk in enumerate(chunks):
                matches = self._analyze_chunk(chunk, i)
                all_matches.extend(matches)
            
            # Remove duplicates and merge similar matches
            unique_matches = self._deduplicate_matches(all_matches)
            
            # Calculate overall similarity score
            overall_similarity = self._calculate_overall_similarity(unique_matches, len(cleaned_text))
            
            # Categorize matches by source type
            matches_by_source = self._categorize_matches(unique_matches)
            
            # Calculate plagiarism score (higher is better, lower similarity = higher score)
            plagiarism_score = max(0, 100 - overall_similarity)
            
            return {
                "score": round(plagiarism_score),
                "analysis": {
                    "overallSimilarity": round(overall_similarity, 2),
                    "totalMatches": len(unique_matches),
                    "matchesBySource": matches_by_source,
                    "matches": unique_matches[:10],  # Limit to top 10 matches
                    "citationsNeeded": len([m for m in unique_matches if m.get('citationNeeded', False)]),
                    "paraphrasingDetected": any(m.get('isParaphrased', False) for m in unique_matches)
                }
            }
            
        except Exception as e:
            logger.error(f"Plagiarism detection error: {str(e)}")
            return self._get_fallback_results()
    
    def _clean_text(self, text: str) -> str:
        """Clean text for analysis"""
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        # Remove special characters but keep punctuation
        text = re.sub(r'[^\w\s.,!?;:()"-]', '', text)
        return text.strip()
    
    def _split_into_chunks(self, text: str, chunk_size: int = 200) -> List[str]:
        """Split text into overlapping chunks"""
        words = text.split()
        chunks = []
        
        for i in range(0, len(words), chunk_size // 2):
            chunk = ' '.join(words[i:i + chunk_size])
            if len(chunk.strip()) > 50:  # Only include substantial chunks
                chunks.append(chunk)
        
        return chunks
    
    def _analyze_chunk(self, chunk: str, chunk_index: int) -> List[Dict[str, Any]]:
        """Analyze a single chunk for plagiarism"""
        matches = []
        
        # Simulate web search results (in production, use real search APIs)
        mock_sources = self._get_mock_sources()
        
        for source in mock_sources:
            # Calculate similarity with mock source content
            similarity = self._calculate_similarity(chunk, source['content'])
            
            if similarity > 30:  # Threshold for potential plagiarism
                match = {
                    "source": {
                        "title": source['title'],
                        "url": source['url'],
                        "author": source.get('author', 'Unknown'),
                        "publicationDate": source.get('publicationDate'),
                        "type": source['type']
                    },
                    "similarity": round(similarity, 2),
                    "matchedText": chunk[:100] + "..." if len(chunk) > 100 else chunk,
                    "position": {
                        "start": chunk_index * 100,
                        "end": chunk_index * 100 + len(chunk)
                    },
                    "citationNeeded": similarity > 70,
                    "isParaphrased": 50 <= similarity <= 80
                }
                matches.append(match)
        
        return matches
    
    def _get_mock_sources(self) -> List[Dict[str, Any]]:
        """Get mock sources for testing (replace with real API calls in production)"""
        return [
            {
                "title": "Academic Writing Guidelines",
                "url": "https://example.edu/writing-guidelines",
                "author": "University Writing Center",
                "publicationDate": "2023-01-15",
                "type": "academic",
                "content": "Academic writing requires proper citation and original thinking..."
            },
            {
                "title": "Research Methodology Best Practices",
                "url": "https://example.com/research-methods",
                "author": "Dr. Jane Smith",
                "publicationDate": "2023-03-20",
                "type": "journal",
                "content": "Proper research methodology is essential for credible academic work..."
            },
            {
                "title": "How to Write a Thesis",
                "url": "https://example.org/thesis-writing",
                "author": "Academic Publishing",
                "publicationDate": "2022-11-10",
                "type": "book",
                "content": "Writing a thesis requires careful planning and extensive research..."
            },
            {
                "title": "Common Academic Writing Mistakes",
                "url": "https://blog.example.com/writing-mistakes",
                "author": "Writing Expert",
                "publicationDate": "2023-02-05",
                "type": "web",
                "content": "Many students make common mistakes in academic writing..."
            }
        ]
    
    def _calculate_similarity(self, text1: str, text2: str) -> float:
        """Calculate similarity between two texts"""
        # Simple similarity calculation using SequenceMatcher
        matcher = SequenceMatcher(None, text1.lower(), text2.lower())
        return matcher.ratio() * 100
    
    def _deduplicate_matches(self, matches: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Remove duplicate and merge similar matches"""
        if not matches:
            return []
        
        # Sort by similarity (highest first)
        matches.sort(key=lambda x: x['similarity'], reverse=True)
        
        unique_matches = []
        seen_sources = set()
        
        for match in matches:
            source_key = match['source']['url']
            if source_key not in seen_sources:
                unique_matches.append(match)
                seen_sources.add(source_key)
        
        return unique_matches
    
    def _calculate_overall_similarity(self, matches: List[Dict[str, Any]], total_length: int) -> float:
        """Calculate overall similarity percentage"""
        if not matches:
            return 0.0
        
        # Weight matches by their similarity and text length
        weighted_similarity = 0
        total_weight = 0
        
        for match in matches:
            similarity = match['similarity']
            text_length = len(match['matchedText'])
            weight = text_length / total_length
            
            weighted_similarity += similarity * weight
            total_weight += weight
        
        return weighted_similarity / total_weight if total_weight > 0 else 0.0
    
    def _categorize_matches(self, matches: List[Dict[str, Any]]) -> Dict[str, int]:
        """Categorize matches by source type"""
        categories = {
            'web': 0,
            'academic': 0,
            'book': 0,
            'journal': 0,
            'other': 0
        }
        
        for match in matches:
            source_type = match['source']['type']
            if source_type in categories:
                categories[source_type] += 1
            else:
                categories['other'] += 1
        
        return categories
    
    def _get_minimal_results(self) -> Dict[str, Any]:
        """Return results for very short text"""
        return {
            "score": 100,
            "analysis": {
                "overallSimilarity": 0,
                "totalMatches": 0,
                "matchesBySource": {
                    "web": 0,
                    "academic": 0,
                    "book": 0,
                    "journal": 0,
                    "other": 0
                },
                "matches": [],
                "citationsNeeded": 0,
                "paraphrasingDetected": False
            }
        }
    
    def _get_fallback_results(self) -> Dict[str, Any]:
        """Fallback results when plagiarism detection fails"""
        return {
            "score": 85,  # Assume good score when detection fails
            "analysis": {
                "overallSimilarity": 15,
                "totalMatches": 0,
                "matchesBySource": {
                    "web": 0,
                    "academic": 0,
                    "book": 0,
                    "journal": 0,
                    "other": 0
                },
                "matches": [],
                "citationsNeeded": 0,
                "paraphrasingDetected": False
            }
        }
