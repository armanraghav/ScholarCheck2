import re
import language_tool_python
from typing import Dict, List, Any
import logging

logger = logging.getLogger(__name__)

class GrammarAnalyzer:
    def __init__(self):
        """Initialize grammar analyzer with LanguageTool"""
        try:
            self.tool = language_tool_python.LanguageTool('en-US')
            self.available = True
            logger.info("Grammar analyzer initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize grammar analyzer: {str(e)}")
            self.tool = None
            self.available = False
    
    def analyze(self, text: str, options: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Analyze text for grammar, spelling, and style issues
        
        Args:
            text: Text to analyze
            options: Analysis options
            
        Returns:
            Dictionary containing analysis results
        """
        if not self.available:
            return self._get_fallback_results(text)
        
        try:
            # Configure language
            language = options.get('language', 'en') if options else 'en'
            if language != 'en':
                # For non-English, we'll use basic rules
                return self._basic_grammar_check(text, language)
            
            # Get grammar matches
            matches = self.tool.check(text)
            
            # Categorize issues
            issues = []
            issues_by_type = {
                'grammar': 0,
                'spelling': 0,
                'punctuation': 0,
                'style': 0,
                'clarity': 0
            }
            
            issues_by_severity = {
                'low': 0,
                'medium': 0,
                'high': 0,
                'critical': 0
            }
            
            for match in matches:
                issue = self._process_match(match, text)
                issues.append(issue)
                
                # Count by type
                issue_type = issue['type']
                if issue_type in issues_by_type:
                    issues_by_type[issue_type] += 1
                
                # Count by severity
                severity = issue['severity']
                if severity in issues_by_severity:
                    issues_by_severity[severity] += 1
            
            # Calculate score (higher is better)
            total_issues = len(issues)
            word_count = len(text.split())
            
            if word_count == 0:
                score = 100
            else:
                # Penalty based on issues per 100 words
                issues_per_100_words = (total_issues / word_count) * 100
                score = max(0, 100 - (issues_per_100_words * 5))
            
            # Generate suggestions
            suggestions = self._generate_suggestions(issues, issues_by_type)
            
            return {
                "score": round(score),
                "analysis": {
                    "totalIssues": total_issues,
                    "issuesByType": issues_by_type,
                    "issuesBySeverity": issues_by_severity,
                    "issues": issues,
                    "suggestions": suggestions
                }
            }
            
        except Exception as e:
            logger.error(f"Grammar analysis error: {str(e)}")
            return self._get_fallback_results(text)
    
    def _process_match(self, match, text: str) -> Dict[str, Any]:
        """Process a LanguageTool match into our format"""
        # Extract text around the match
        start = max(0, match.offset - 20)
        end = min(len(text), match.offset + match.errorLength + 20)
        context = text[start:end]
        
        # Determine issue type
        issue_type = self._categorize_issue(match.ruleId, match.message)
        
        # Determine severity
        severity = self._determine_severity(match.ruleId, match.category)
        
        return {
            "type": issue_type,
            "severity": severity,
            "message": match.message,
            "suggestion": match.replacements[0] if match.replacements else None,
            "position": {
                "start": match.offset,
                "end": match.offset + match.errorLength
            },
            "context": context.strip(),
            "rule": match.ruleId,
            "confidence": 85  # Default confidence
        }
    
    def _categorize_issue(self, rule_id: str, message: str) -> str:
        """Categorize issue based on rule ID and message"""
        message_lower = message.lower()
        
        if 'spell' in rule_id.lower() or 'spell' in message_lower:
            return 'spelling'
        elif 'punctuation' in rule_id.lower() or 'punctuation' in message_lower:
            return 'punctuation'
        elif any(word in message_lower for word in ['style', 'wordy', 'redundant']):
            return 'style'
        elif any(word in message_lower for word in ['unclear', 'confusing', 'ambiguous']):
            return 'clarity'
        else:
            return 'grammar'
    
    def _determine_severity(self, rule_id: str, category: str) -> str:
        """Determine severity of an issue"""
        # Critical issues
        if any(rule in rule_id.lower() for rule in ['double_space', 'triple_space']):
            return 'critical'
        
        # High severity
        if category in ['TYPOS', 'GRAMMAR']:
            return 'high'
        
        # Medium severity
        if category in ['STYLE', 'REDUNDANCY']:
            return 'medium'
        
        # Low severity
        return 'low'
    
    def _generate_suggestions(self, issues: List[Dict], issues_by_type: Dict[str, int]) -> List[str]:
        """Generate general suggestions based on issues found"""
        suggestions = []
        
        if issues_by_type['spelling'] > 0:
            suggestions.append("Review spelling errors and use spell-check tools")
        
        if issues_by_type['grammar'] > 0:
            suggestions.append("Check grammar rules and sentence structure")
        
        if issues_by_type['punctuation'] > 0:
            suggestions.append("Review punctuation usage and formatting")
        
        if issues_by_type['style'] > 0:
            suggestions.append("Consider simplifying sentence structure and removing redundancy")
        
        if issues_by_type['clarity'] > 0:
            suggestions.append("Improve clarity by using simpler, more direct language")
        
        if not suggestions:
            suggestions.append("Text appears to be well-written with minimal issues")
        
        return suggestions
    
    def _basic_grammar_check(self, text: str, language: str) -> Dict[str, Any]:
        """Basic grammar check for non-English languages"""
        issues = []
        
        # Basic checks that work for most languages
        sentences = re.split(r'[.!?]+', text)
        
        for i, sentence in enumerate(sentences):
            sentence = sentence.strip()
            if not sentence:
                continue
            
            # Check for proper capitalization
            if sentence and not sentence[0].isupper():
                issues.append({
                    "type": "grammar",
                    "severity": "medium",
                    "message": "Sentence should start with a capital letter",
                    "suggestion": sentence.capitalize(),
                    "position": {"start": 0, "end": len(sentence)},
                    "context": sentence,
                    "rule": "capitalization",
                    "confidence": 90
                })
            
            # Check for multiple spaces
            if '  ' in sentence:
                issues.append({
                    "type": "punctuation",
                    "severity": "low",
                    "message": "Multiple consecutive spaces detected",
                    "suggestion": sentence.replace('  ', ' '),
                    "position": {"start": 0, "end": len(sentence)},
                    "context": sentence,
                    "rule": "multiple_spaces",
                    "confidence": 95
                })
        
        total_issues = len(issues)
        word_count = len(text.split())
        
        if word_count == 0:
            score = 100
        else:
            issues_per_100_words = (total_issues / word_count) * 100
            score = max(0, 100 - (issues_per_100_words * 3))
        
        return {
            "score": round(score),
            "analysis": {
                "totalIssues": total_issues,
                "issuesByType": {
                    "grammar": len([i for i in issues if i['type'] == 'grammar']),
                    "spelling": 0,
                    "punctuation": len([i for i in issues if i['type'] == 'punctuation']),
                    "style": 0,
                    "clarity": 0
                },
                "issuesBySeverity": {
                    "low": len([i for i in issues if i['severity'] == 'low']),
                    "medium": len([i for i in issues if i['severity'] == 'medium']),
                    "high": 0,
                    "critical": 0
                },
                "issues": issues,
                "suggestions": ["Use a language-specific grammar checker for better results"]
            }
        }
    
    def _get_fallback_results(self, text: str) -> Dict[str, Any]:
        """Fallback results when LanguageTool is not available"""
        word_count = len(text.split())
        
        # Very basic analysis
        issues = []
        
        # Check for basic issues
        if word_count > 0:
            sentences = text.split('.')
            for sentence in sentences:
                sentence = sentence.strip()
                if sentence and not sentence[0].isupper():
                    issues.append({
                        "type": "grammar",
                        "severity": "medium",
                        "message": "Sentence should start with a capital letter",
                        "suggestion": sentence.capitalize(),
                        "position": {"start": 0, "end": len(sentence)},
                        "context": sentence,
                        "rule": "capitalization",
                        "confidence": 80
                    })
        
        total_issues = len(issues)
        score = max(0, 100 - (total_issues * 5))
        
        return {
            "score": round(score),
            "analysis": {
                "totalIssues": total_issues,
                "issuesByType": {
                    "grammar": total_issues,
                    "spelling": 0,
                    "punctuation": 0,
                    "style": 0,
                    "clarity": 0
                },
                "issuesBySeverity": {
                    "low": 0,
                    "medium": total_issues,
                    "high": 0,
                    "critical": 0
                },
                "issues": issues,
                "suggestions": ["Grammar analysis service temporarily unavailable"]
            }
        }
