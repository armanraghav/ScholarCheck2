import re
from typing import Dict, List, Any
import logging

logger = logging.getLogger(__name__)

class FormattingAnalyzer:
    def __init__(self):
        """Initialize formatting analyzer"""
        self.citation_patterns = {
            'APA': [
                r'\([A-Za-z]+,\s*\d{4}\)',  # (Author, 2023)
                r'[A-Za-z]+\s*\(\d{4}\)',    # Author (2023)
            ],
            'MLA': [
                r'\([A-Za-z]+\s+\d+\)',      # (Author 23)
                r'\([A-Za-z]+,\s+[A-Za-z]+\.\s+"[^"]+"\)',  # (Author, First. "Title")
            ],
            'Chicago': [
                r'\d+\.\s*[A-Za-z]+,\s*"[^"]+",\s*\d{4}',  # 1. Author, "Title", 2023
                r'\([A-Za-z]+\s+\d{4},\s*\d+\)',  # (Author 2023, 123)
            ],
            'IEEE': [
                r'\[\d+\]',  # [1]
                r'\[[A-Za-z]+\d+\]',  # [ABC23]
            ]
        }
        
        self.reference_patterns = {
            'APA': r'^[A-Za-z]+,\s*[A-Z]\.\s*\(\d{4}\)\.\s*.*\.',
            'MLA': r'^[A-Za-z]+,\s*[A-Z]\.\s*"[^"]+"\s*\..*\.',
            'Chicago': r'^\d+\.\s*[A-Za-z]+,\s*"[^"]+"\s*\..*\.',
            'IEEE': r'^\[\d+\]\s*[A-Za-z]+.*'
        }
        
        logger.info("Formatting analyzer initialized")
    
    def analyze(self, text: str, options: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Analyze text formatting according to academic standards
        
        Args:
            text: Text to analyze
            options: Analysis options including preferred style
            
        Returns:
            Dictionary containing formatting analysis results
        """
        try:
            # Detect citation style
            detected_style = self._detect_citation_style(text)
            preferred_style = options.get('citationStyle', 'APA') if options else 'APA'
            
            # Analyze different formatting aspects
            citation_issues = self._analyze_citations(text, preferred_style)
            reference_issues = self._analyze_references(text, preferred_style)
            heading_issues = self._analyze_headings(text)
            spacing_issues = self._analyze_spacing(text)
            structure_issues = self._analyze_structure(text)
            
            # Combine all issues
            all_issues = citation_issues + reference_issues + heading_issues + spacing_issues + structure_issues
            
            # Categorize issues
            issues_by_type = self._categorize_issues(all_issues)
            
            # Calculate formatting score
            total_issues = len(all_issues)
            word_count = len(text.split())
            
            if word_count == 0:
                score = 100
            else:
                # Penalty based on issues per 1000 words
                issues_per_1000_words = (total_issues / word_count) * 1000
                score = max(0, 100 - (issues_per_1000_words * 2))
            
            # Generate suggestions
            suggestions = self._generate_suggestions(all_issues, detected_style, preferred_style)
            
            return {
                "score": round(score),
                "analysis": {
                    "standard": detected_style,
                    "totalIssues": total_issues,
                    "issuesByType": issues_by_type,
                    "issues": all_issues[:20],  # Limit to top 20 issues
                    "suggestions": suggestions
                }
            }
            
        except Exception as e:
            logger.error(f"Formatting analysis error: {str(e)}")
            return self._get_fallback_results()
    
    def _detect_citation_style(self, text: str) -> str:
        """Detect the citation style used in the text"""
        style_scores = {}
        
        for style, patterns in self.citation_patterns.items():
            score = 0
            for pattern in patterns:
                matches = re.findall(pattern, text)
                score += len(matches)
            style_scores[style] = score
        
        # Return the style with the highest score
        if style_scores:
            detected_style = max(style_scores, key=style_scores.get)
            if style_scores[detected_style] > 0:
                return detected_style
        
        return 'unknown'
    
    def _analyze_citations(self, text: str, preferred_style: str) -> List[Dict[str, Any]]:
        """Analyze in-text citations"""
        issues = []
        
        # Check for missing citations around quotes
        quote_pattern = r'"[^"]{20,}"'  # Quotes longer than 20 characters
        quotes = re.finditer(quote_pattern, text)
        
        for quote_match in quotes:
            quote_start = quote_match.start()
            quote_end = quote_match.end()
            
            # Check if there's a citation near the quote (within 50 characters)
            nearby_text = text[max(0, quote_start-50):quote_end+50]
            
            if not any(re.search(pattern, nearby_text) for pattern in self.citation_patterns[preferred_style]):
                issues.append({
                    "type": "citation",
                    "severity": "high",
                    "message": f"Missing citation for quote: {quote_match.group()[:50]}...",
                    "suggestion": f"Add proper {preferred_style} citation after the quote",
                    "position": quote_end,
                    "standard": preferred_style
                })
        
        # Check for inconsistent citation format
        found_styles = set()
        for style, patterns in self.citation_patterns.items():
            for pattern in patterns:
                if re.search(pattern, text):
                    found_styles.add(style)
        
        if len(found_styles) > 1:
            issues.append({
                "type": "citation",
                "severity": "medium",
                "message": f"Mixed citation styles detected: {', '.join(found_styles)}",
                "suggestion": f"Use consistent {preferred_style} citation style throughout",
                "position": 0,
                "standard": preferred_style
            })
        
        return issues
    
    def _analyze_references(self, text: str, preferred_style: str) -> List[Dict[str, Any]]:
        """Analyze reference list formatting"""
        issues = []
        
        # Look for reference list section
        reference_section = re.search(r'(?:references?|bibliography|works?\s+cited)', text, re.IGNORECASE)
        
        if not reference_section:
            issues.append({
                "type": "reference",
                "severity": "high",
                "message": "No reference list found",
                "suggestion": "Add a properly formatted reference list",
                "position": len(text),
                "standard": preferred_style
            })
            return issues
        
        # Check reference formatting
        ref_start = reference_section.end()
        ref_text = text[ref_start:]
        
        # Split into individual references
        references = re.split(r'\n(?=\d+\.|\w+,\s)', ref_text)
        references = [ref.strip() for ref in references if ref.strip()]
        
        for i, ref in enumerate(references):
            if not re.match(self.reference_patterns.get(preferred_style, r'.*'), ref):
                issues.append({
                    "type": "reference",
                    "severity": "medium",
                    "message": f"Reference {i+1} doesn't match {preferred_style} format",
                    "suggestion": f"Format according to {preferred_style} style guide",
                    "position": ref_start + text[ref_start:].find(ref),
                    "standard": preferred_style
                })
        
        return issues
    
    def _analyze_headings(self, text: str) -> List[Dict[str, Any]]:
        """Analyze heading structure and formatting"""
        issues = []
        
        # Find headings (lines that are shorter and might be headings)
        lines = text.split('\n')
        
        for i, line in enumerate(lines):
            line = line.strip()
            
            # Check if line might be a heading (short, no punctuation at end)
            if (10 < len(line) < 100 and 
                not line.endswith('.') and 
                not line.endswith(',') and
                not line.endswith(';') and
                line.isupper() or line.istitle()):
                
                # Check heading formatting
                if line.isupper():
                    issues.append({
                        "type": "heading",
                        "severity": "low",
                        "message": f"All caps heading: {line[:50]}...",
                        "suggestion": "Use title case for headings",
                        "position": sum(len(l) + 1 for l in lines[:i]),
                        "standard": "APA"
                    })
                
                # Check for heading hierarchy (simple check)
                if i > 0 and not lines[i-1].strip():
                    # This might be a main heading
                    pass
                elif i > 1 and not lines[i-1].strip() and not lines[i-2].strip():
                    # This might be a subheading
                    pass
        
        return issues
    
    def _analyze_spacing(self, text: str) -> List[Dict[str, Any]]:
        """Analyze spacing and line breaks"""
        issues = []
        
        # Check for multiple spaces
        multiple_spaces = re.finditer(r'  +', text)
        for match in multiple_spaces:
            issues.append({
                "type": "spacing",
                "severity": "low",
                "message": "Multiple consecutive spaces detected",
                "suggestion": "Use single space between words",
                "position": match.start(),
                "standard": "APA"
            })
        
        # Check for missing spaces after punctuation
        missing_spaces = re.finditer(r'[.!?][A-Za-z]', text)
        for match in missing_spaces:
            issues.append({
                "type": "spacing",
                "severity": "medium",
                "message": "Missing space after punctuation",
                "suggestion": "Add space after sentence-ending punctuation",
                "position": match.start() + 1,
                "standard": "APA"
            })
        
        # Check for double line breaks (paragraph spacing)
        double_breaks = re.finditer(r'\n\s*\n\s*\n', text)
        for match in double_breaks:
            issues.append({
                "type": "spacing",
                "severity": "low",
                "message": "Excessive line breaks",
                "suggestion": "Use single line break between paragraphs",
                "position": match.start(),
                "standard": "APA"
            })
        
        return issues
    
    def _analyze_structure(self, text: str) -> List[Dict[str, Any]]:
        """Analyze overall document structure"""
        issues = []
        
        # Check for title
        if not re.search(r'^(title|abstract|introduction)', text[:200], re.IGNORECASE):
            issues.append({
                "type": "structure",
                "severity": "medium",
                "message": "Document may be missing proper structure",
                "suggestion": "Include title, abstract, and introduction sections",
                "position": 0,
                "standard": "APA"
            })
        
        # Check paragraph length
        paragraphs = re.split(r'\n\s*\n', text)
        for i, paragraph in enumerate(paragraphs):
            word_count = len(paragraph.split())
            if word_count > 200:
                issues.append({
                    "type": "structure",
                    "severity": "low",
                    "message": f"Paragraph {i+1} is very long ({word_count} words)",
                    "suggestion": "Consider breaking into shorter paragraphs",
                    "position": sum(len(p) + 2 for p in paragraphs[:i]),
                    "standard": "APA"
                })
            elif word_count < 20 and i > 0:  # Skip title/heading paragraphs
                issues.append({
                    "type": "structure",
                    "severity": "low",
                    "message": f"Paragraph {i+1} is very short ({word_count} words)",
                    "suggestion": "Consider combining with adjacent paragraph",
                    "position": sum(len(p) + 2 for p in paragraphs[:i]),
                    "standard": "APA"
                })
        
        return issues
    
    def _categorize_issues(self, issues: List[Dict[str, Any]]) -> Dict[str, int]:
        """Categorize issues by type"""
        categories = {
            "citation": 0,
            "reference": 0,
            "heading": 0,
            "spacing": 0,
            "font": 0,
            "margins": 0,
            "structure": 0
        }
        
        for issue in issues:
            issue_type = issue['type']
            if issue_type in categories:
                categories[issue_type] += 1
        
        return categories
    
    def _generate_suggestions(self, issues: List[Dict[str, Any]], detected_style: str, preferred_style: str) -> List[str]:
        """Generate formatting suggestions"""
        suggestions = []
        
        if detected_style != preferred_style and detected_style != 'unknown':
            suggestions.append(f"Consider converting from {detected_style} to {preferred_style} style")
        
        issue_types = [issue['type'] for issue in issues]
        
        if 'citation' in issue_types:
            suggestions.append(f"Review and format citations according to {preferred_style} style guide")
        
        if 'reference' in issue_types:
            suggestions.append("Ensure reference list follows proper formatting guidelines")
        
        if 'spacing' in issue_types:
            suggestions.append("Check spacing and line breaks throughout the document")
        
        if 'structure' in issue_types:
            suggestions.append("Review document structure and paragraph organization")
        
        if not suggestions:
            suggestions.append("Document formatting appears to be well-structured")
        
        return suggestions
    
    def _get_fallback_results(self) -> Dict[str, Any]:
        """Fallback results when formatting analysis fails"""
        return {
            "score": 75,
            "analysis": {
                "standard": "unknown",
                "totalIssues": 0,
                "issuesByType": {
                    "citation": 0,
                    "reference": 0,
                    "heading": 0,
                    "spacing": 0,
                    "font": 0,
                    "margins": 0,
                    "structure": 0
                },
                "issues": [],
                "suggestions": ["Formatting analysis temporarily unavailable"]
            }
        }
