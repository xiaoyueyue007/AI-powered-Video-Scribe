import logging
from openai import OpenAI
from typing import Optional
import re

logger = logging.getLogger(__name__)

class Translator:
    """文本翻译器，使用GPT-4o或免费Google翻译进行翻译"""
    
    def __init__(self):
        self.client = None
        self._init_openai_client()
        
        # 语言映射
        self.language_map = {
            "zh": "中文（简体）",
            "zh-tw": "中文（繁体）", 
            "en": "English",
            "ja": "日本語",
            "ko": "한국어",
            "fr": "Français",
            "de": "Deutsch",
            "es": "Español",
            "it": "Italiano",
            "pt": "Português",
            "ru": "Русский",
            "ar": "العربية",
            "hi": "हिन्दी"
        }
    
    def _init_openai_client(self):
        """初始化OpenAI客户端"""
        try:
            import os
            api_key = os.getenv("OPENAI_API_KEY")
            base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
            
            if not api_key:
                logger.warning("未设置OPENAI_API_KEY环境变量")
                return
                
            self.client = OpenAI(
                api_key=api_key,
                base_url=base_url
            )
            logger.info("OpenAI客户端初始化成功")
            
        except Exception as e:
            logger.error(f"初始化OpenAI客户端失败: {str(e)}")
            self.client = None

    def _get_client(self, provided_api_key: Optional[str] = None):
        """获取带或不带传入 API key 的 OpenAI 客户端"""
        import os
        if provided_api_key:
            base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
            return OpenAI(api_key=provided_api_key, base_url=base_url)
        return self.client
    
    def _detect_source_language(self, text: str) -> str:
        """检测源文本语言"""
        if "**检测语言:**" in text:
            lines = text.split('\n')
            for line in lines:
                if "**检测语言:**" in line:
                    lang = line.split(":")[-1].strip()
                    return lang
        
        # 基于字符统计的简单检测
        total_chars = len(text)
        if total_chars == 0:
            return "en"
        
        # 统计中文字符
        chinese_chars = len(re.findall(r'[\u4e00-\u9fff]', text))
        chinese_ratio = chinese_chars / total_chars
        
        # 统计日文字符
        japanese_chars = len(re.findall(r'[\u3040-\u309f\u30a0-\u30ff]', text))
        japanese_ratio = japanese_chars / total_chars
        
        # 统计韩文字符
        korean_chars = len(re.findall(r'[\uac00-\ud7af]', text))
        korean_ratio = korean_chars / total_chars
        
        if chinese_ratio > 0.1:
            return "zh"
        elif japanese_ratio > 0.05:
            return "ja"
        elif korean_ratio > 0.05:
            return "ko"
        else:
            return "en"
    
    def _smart_chunk_text(self, text: str, max_chars_per_chunk: int = 4000) -> list:
        """智能分块文本用于翻译"""
        chunks = []
        
        # 首先按段落分割
        paragraphs = [p for p in text.split('\n\n') if p.strip()]
        current_chunk = ""
        
        for paragraph in paragraphs:
            # 如果当前段落加上现有块超过限制
            if len(current_chunk) + len(paragraph) + 2 > max_chars_per_chunk and current_chunk:
                chunks.append(current_chunk.strip())
                current_chunk = paragraph
            else:
                if current_chunk:
                    current_chunk += "\n\n" + paragraph
                else:
                    current_chunk = paragraph
        
        # 添加最后一块
        if current_chunk.strip():
            chunks.append(current_chunk.strip())
        
        # 如果某个块仍然太长，按句子进一步分割
        final_chunks = []
        for chunk in chunks:
            if len(chunk) <= max_chars_per_chunk:
                final_chunks.append(chunk)
            else:
                # 按句子分割
                sentences = re.split(r'[.!?。！？]\s+', chunk)
                current_sub_chunk = ""
                
                for sentence in sentences:
                    if len(current_sub_chunk) + len(sentence) + 2 > max_chars_per_chunk and current_sub_chunk:
                        final_chunks.append(current_sub_chunk.strip())
                        current_sub_chunk = sentence
                    else:
                        if current_sub_chunk:
                            current_sub_chunk += ". " + sentence
                        else:
                            current_sub_chunk = sentence
                
                if current_sub_chunk.strip():
                    final_chunks.append(current_sub_chunk.strip())
        
        return final_chunks
    
    async def translate_text_google(self, text: str, target_language: str, source_language: str) -> str:
        """使用免费deep-translator接口翻译"""
        from deep_translator import GoogleTranslator
        
        try:
            target_lang = target_language.lower()
            # 根据 deep-translator 支持的简中代码映射
            if target_lang == "zh": target_lang = "zh-CN"
            if target_lang == "zh-cn": target_lang = "zh-CN"
            
            translator = GoogleTranslator(source='auto', target=target_lang)
            
            # Translate chunks directly
            chunks = self._smart_chunk_text(text, max_chars_per_chunk=3000)
            translated_chunks = []
            
            for chunk in chunks:
                if not chunk.strip(): continue
                res = translator.translate(chunk)
                translated_chunks.append(res)
                
            return "\n\n".join(translated_chunks)
        except Exception as e:
            logger.error(f"免费翻译接口调用失败: {str(e)}")
            raise e
            
    async def translate_text(self, text: str, target_language: str, source_language: Optional[str] = None, api_key: Optional[str] = None) -> str:
        """
        翻译文本到目标语言
        """
        try:
            # 检测源语言
            if not source_language:
                source_language = self._detect_source_language(text)
            
            # 如果源语言和目标语言相同，直接返回
            if source_language == target_language:
                return text
            
            client = self._get_client(api_key)
            if not client:
                logger.info("OpenAI API未配置，尝试使用免费 Google 翻译")
                try:
                    return await self.translate_text_google(text, target_language, source_language)
                except Exception as ex:
                    logger.warning("Google 翻译失败，取消翻译步骤")
                    return text
            
            source_lang_name = self.language_map.get(source_language, source_language)
            target_lang_name = self.language_map.get(target_language, target_language)
            
            logger.info(f"使用 OpenAI 开始翻译：{source_lang_name} -> {target_lang_name}")
            
            if len(text) > 3000:
                return await self._translate_with_chunks(client, text, target_lang_name, source_lang_name)
            else:
                return await self._translate_single_text(client, text, target_lang_name, source_lang_name)
                
        except Exception as e:
            logger.error(f"翻译失败: {str(e)}")
            return text
    
    async def _translate_single_text(self, client: OpenAI, text: str, target_lang_name: str, source_lang_name: str) -> str:
        """翻译单个文本块"""
        system_prompt = f"""你是专业翻译专家。请将{source_lang_name}文本准确翻译为{target_lang_name}。

翻译要求：
- 保持原文的格式和结构（包括段落分隔、标题等）
- 准确传达原意，语言自然流畅
- 保留专业术语的准确性
- 不要添加解释或注释
- 如果遇到Markdown格式，请保持格式不变"""

        user_prompt = f"""请将以下{source_lang_name}文本翻译为{target_lang_name}：

{text}

只返回翻译结果，不要添加任何说明。"""

        try:
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=4000,
                temperature=0.1
            )
            
            return response.choices[0].message.content
            
        except Exception as e:
            logger.error(f"单文本翻译失败: {e}")
            return text
    
    async def _translate_with_chunks(self, client: OpenAI, text: str, target_lang_name: str, source_lang_name: str) -> str:
        """分块翻译长文本"""
        chunks = self._smart_chunk_text(text, max_chars_per_chunk=4000)
        
        translated_chunks = []
        
        for i, chunk in enumerate(chunks):
            system_prompt = f"""你是专业翻译专家。请将{source_lang_name}文本准确翻译为{target_lang_name}。

这是完整文档的第{i+1}部分，共{len(chunks)}部分。

翻译要求：
- 保持原文的格式和结构
- 准确传达原意，语言自然流畅
- 保留专业术语的准确性
- 不要添加解释或注释
- 保持与前后文的连贯性"""

            user_prompt = f"""请将以下{source_lang_name}文本翻译为{target_lang_name}：

{chunk}

只返回翻译结果。"""

            try:
                response = client.chat.completions.create(
                    model="gpt-4o",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    max_tokens=4000,
                    temperature=0.1
                )
                
                translated_chunk = response.choices[0].message.content
                translated_chunks.append(translated_chunk)
                
            except Exception as e:
                logger.error(f"翻译第 {i+1} 块失败: {e}")
                translated_chunks.append(chunk)
        
        return "\n\n".join(translated_chunks)
    
    def should_translate(self, source_language: str, target_language: str) -> bool:
        """判断是否需要翻译"""
        if not source_language or not target_language:
            return False
        
        source_lang = source_language.lower().strip()
        target_lang = target_language.lower().strip()
        
        if source_lang == target_lang:
            return False
        
        chinese_variants = ["zh", "zh-cn", "zh-hans", "chinese"]
        if source_lang in chinese_variants and target_lang in chinese_variants:
            return False
        
        return True
