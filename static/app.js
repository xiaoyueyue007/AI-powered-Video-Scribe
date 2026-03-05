class VideoTranscriber {
    constructor() {
        this.apiBase = 'http://localhost:8000/api';
        this.currentLanguage = 'en';
        
        // Task Queue State
        this.taskQueue = [];
        this.activeTask = null;
        this.tasksData = {}; // map of taskId -> task info
        this.isQueuePaused = false; // 转录队列是否暂停
        
        this.translations = {
            en: {
                title: "AI-powered-Video-Scribe",
                subtitle: "Supports automatic transcription and AI summary for YouTube, Tiktok, Bilibili and other platforms",
                video_url: "Video URLs (One per line)",
                video_url_placeholder: "Enter YouTube, Tiktok, Bilibili or other platform video URLs...\nOne URL per line",
                api_key: "API Key (Optional)",
                api_key_placeholder: "Enter OpenAI API Key for AI summary/translation. Leave blank for basic transcription.",
                summary_language: "Summary Language",
                start_transcription: "Start",
                processing_tasks: "Processing Tasks",
                batch_download: "Batch Download ZIP",
                preparing: "Preparing...",
                transcription_results: "Results",
                download_transcript: "Download Transcript",
                download_translation: "Download Translation",
                download_summary: "Download Summary",
                transcript_text: "Transcript Text",
                translation: "Translation",
                intelligent_summary: "AI Summary",
                footer_text: "Powered by AI, supports multi-platform video transcription",
                processing: "Processing...",
                downloading_video: "Downloading video...",
                parsing_video: "Parsing video info...",
                transcribing_audio: "Transcribing audio...",
                optimizing_transcript: "Optimizing transcript...",
                generating_summary: "Generating summary...",
                completed: "Processing completed!",
                error_invalid_url: "Please enter at least one valid video URL",
                error_processing_failed: "Processing failed: ",
                error_task_not_found: "Task not found",
                error_task_not_completed: "Task not completed yet",
                error_invalid_file_type: "Invalid file type",
                error_file_not_found: "File not found",
                error_download_failed: "Download failed: ",
                error_no_file_to_download: "No file available for download",
                queued: "Queued",
                pause_queue: "Pause Queue",
                resume_queue: "Resume Queue"
            },
            zh: {
                title: "AI-powered-Video-Scribe",
                subtitle: "支持YouTube、Tiktok、Bilibili等平台的视频自动转录和智能摘要",
                video_url: "视频链接（每行一个）",
                video_url_placeholder: "请输入YouTube、Tiktok、Bilibili等平台的视频链接...\n每行一个URL",
                api_key: "API Key (可选)",
                api_key_placeholder: "输入OpenAI API Key用于AI摘要/翻译。留空则仅进行基础转录。",
                summary_language: "摘要语言",
                start_transcription: "开始处理",
                processing_tasks: "处理任务列表",
                batch_download: "批量下载 ZIP",
                preparing: "准备中...",
                transcription_results: "转录结果",
                download_transcript: "下载转录",
                download_translation: "下载翻译",
                download_summary: "下载摘要",
                transcript_text: "转录文本",
                translation: "翻译",
                intelligent_summary: "智能摘要",
                footer_text: "由AI驱动，支持多平台视频转录",
                processing: "处理中...",
                downloading_video: "正在下载视频...",
                parsing_video: "正在解析视频信息...",
                transcribing_audio: "正在转录音频...",
                optimizing_transcript: "正在优化转录文本...",
                generating_summary: "正在生成摘要...",
                completed: "处理完成！",
                error_invalid_url: "请输入至少一个有效的视频链接",
                error_processing_failed: "处理失败: ",
                error_task_not_found: "任务不存在",
                error_task_not_completed: "任务尚未完成",
                error_invalid_file_type: "无效的文件类型",
                error_file_not_found: "文件不存在",
                error_download_failed: "下载文件失败: ",
                error_no_file_to_download: "没有可下载的文件",
                queued: "排队中",
                pause_queue: "暂停转录队列",
                resume_queue: "继续转录队列"
            }
        };
        
        this.initializeElements();
        this.bindEvents();
        this.initializeLanguage();
    }
    
    initializeElements() {
        this.form = document.getElementById('videoForm');
        this.videoUrlInput = document.getElementById('videoUrl');
        this.apiKeyInput = document.getElementById('apiKey');
        this.summaryLanguageSelect = document.getElementById('summaryLanguage');
        this.submitBtn = document.getElementById('submitBtn');
        
        this.taskListSection = document.getElementById('taskListSection');
        this.taskListContainer = document.getElementById('taskListContainer');
        this.batchDownloadBtn = document.getElementById('batchDownloadBtn');
        this.pauseQueueBtn = document.getElementById('pauseQueueBtn');
        
        this.errorAlert = document.getElementById('errorAlert');
        this.errorMessage = document.getElementById('errorMessage');
        
        this.resultsSection = document.getElementById('resultsSection');
        this.scriptContent = document.getElementById('scriptContent');
        this.translationContent = document.getElementById('translationContent');
        this.summaryContent = document.getElementById('summaryContent');
        this.downloadScriptBtn = document.getElementById('downloadScript');
        this.downloadTranslationBtn = document.getElementById('downloadTranslation');
        this.downloadSummaryBtn = document.getElementById('downloadSummary');
        this.translationTabBtn = document.getElementById('translationTabBtn');
        
        this.tabButtons = document.querySelectorAll('.tab-button');
        this.tabContents = document.querySelectorAll('.tab-content');
        
        this.langToggle = document.getElementById('langToggle');
        this.langTabButtons = document.querySelectorAll('.lang-tab');
    }
    
    bindEvents() {
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });
        
        this.tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                this.switchTab(button.dataset.tab);
            });
        });
        
        if (this.downloadScriptBtn) this.downloadScriptBtn.addEventListener('click', () => this.downloadFile('script'));
        if (this.downloadTranslationBtn) this.downloadTranslationBtn.addEventListener('click', () => this.downloadFile('translation'));
        if (this.downloadSummaryBtn) this.downloadSummaryBtn.addEventListener('click', () => this.downloadFile('summary'));
        
        if (this.batchDownloadBtn) {
            this.batchDownloadBtn.addEventListener('click', () => this.downloadBatch());
        }
        
        if (this.pauseQueueBtn) {
            this.pauseQueueBtn.addEventListener('click', () => this.toggleQueuePause());
        }
        
        if (this.langTabButtons && this.langTabButtons.length) {
            this.langTabButtons.forEach(button => {
                button.addEventListener('click', () => {
                    const lang = button.dataset.lang;
                    if (lang && lang !== this.currentLanguage) {
                        this.switchLanguage(lang);
                    }
                });
            });
        }
    }
    
    initializeLanguage() {
        this.switchLanguage('en');
    }
    
    toggleLanguage() {
        this.currentLanguage = this.currentLanguage === 'en' ? 'zh' : 'en';
        this.switchLanguage(this.currentLanguage);
    }
    
    switchLanguage(lang) {
        this.currentLanguage = lang;
        
        if (this.langTabButtons && this.langTabButtons.length) {
            this.langTabButtons.forEach(button => {
                button.classList.toggle('active', button.dataset.lang === lang);
            });
        }
        this.updatePageText();
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
        document.title = this.t('title');
        this.renderTaskQueue(); // re-render queue labels
        this.updateBatchDownloadLabel();
    }
    
    t(key) {
        return this.translations[this.currentLanguage][key] || key;
    }
    
    updatePageText() {
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            element.textContent = this.t(key);
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            element.placeholder = this.t(key);
        });
    }
    
    handleFormSubmit() {
        const urlsRaw = this.videoUrlInput.value;
        const urls = urlsRaw.split('\n').map(u => u.trim()).filter(u => u.length > 0);
        const apiKey = this.apiKeyInput.value.trim();
        const summaryLanguage = this.summaryLanguageSelect.value;
        
        if (urls.length === 0) {
            this.showError(this.t('error_invalid_url'));
            return;
        }

        this.hideError();
        this.taskListSection.style.display = 'block';
        this.videoUrlInput.value = ''; // clear input
        
        // Add to queue
        urls.forEach(url => {
            const tempId = 'queued_' + Math.random().toString(36).substr(2, 9);
            const task = {
                id: tempId,
                realId: null,
                url: url,
                apiKey: apiKey,
                summaryLanguage: summaryLanguage,
                status: 'queued',
                progress: 0,
                message: this.t('queued'),
                result: null
            };
            this.taskQueue.push(task);
            this.tasksData[tempId] = task;
        });
        
        this.renderTaskQueue();
        this.processQueue();
    }
    
    async processQueue() {
        if (this.activeTask != null) return; // Currently processing
        if (this.isQueuePaused) return; // 队列暂停时不继续新任务
        
        // Find next queued
        const nextTask = this.taskQueue.find(t => t.status === 'queued');
        if (!nextTask) return; // Queue empty or all done
        
        this.activeTask = nextTask;
        this.activeTask.status = 'processing';
        this.activeTask.message = this.t('preparing');
        this.renderTaskQueue();
        
        // Send request
        try {
            const formData = new FormData();
            formData.append('url', this.activeTask.url);
            formData.append('summary_language', this.activeTask.summaryLanguage);
            if (this.activeTask.apiKey) {
                formData.append('api_key', this.activeTask.apiKey);
            }
            
            const response = await fetch(`${this.apiBase}/process-video`, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Request failed');
            }
            
            const data = await response.json();
            
            // Map real ID
            const oldId = this.activeTask.id;
            this.activeTask.realId = data.task_id;
            this.tasksData[data.task_id] = this.activeTask;
            
            this.startSSE(data.task_id);
            
        } catch (error) {
            console.error('Start transcription failed:', error);
            this.activeTask.status = 'error';
            this.activeTask.message = error.message;
            this.activeTask = null;
            this.renderTaskQueue();
            this.processQueue(); // Next
        }
    }
    
    startSSE(taskId) {
        const taskObj = this.tasksData[taskId];
        if (!taskObj) return;
        
        const eventSource = new EventSource(`${this.apiBase}/task-stream/${taskId}`);
        taskObj.eventSource = eventSource;
        
        eventSource.onmessage = (event) => {
            try {
                const task = JSON.parse(event.data);
                if (task.type === 'heartbeat') return;
                
                taskObj.progress = task.progress || 0;
                taskObj.message = this.translateServerMessage(task.message || "");
                
                if (task.status === 'completed') {
                    taskObj.status = 'completed';
                    taskObj.result = task; // Save full result
                    this.finishCurrentTask(eventSource);
                } else if (task.status === 'error') {
                    taskObj.status = 'error';
                    taskObj.message = task.error || 'Error processing';
                    this.finishCurrentTask(eventSource);
                }
                
                this.renderTaskQueue();
            } catch (error) {
                console.error('SSE parsing error:', error);
            }
        };
        
        eventSource.onerror = async (error) => {
            console.error('SSE Error:', error);
            this.finishCurrentTask(eventSource);
            taskObj.status = 'error';
            taskObj.message = 'SSE disconnected';
            this.renderTaskQueue();
        };
    }
    
    finishCurrentTask(eventSource) {
        if (eventSource) eventSource.close();
        this.activeTask = null;
        this.updateBatchDownloadButton();
        this.processQueue(); // continue to next
    }
    
    translateServerMessage(msg) {
        if (msg.includes('下载视频') || msg.includes('downloading') || msg.toLowerCase().includes('downloading')) return this.t('downloading_video');
        if (msg.includes('解析') || msg.toLowerCase().includes('parsing')) return this.t('parsing_video');
        if (msg.includes('转录') || msg.toLowerCase().includes('transcrib')) return this.t('transcribing_audio');
        if (msg.includes('优化') || msg.toLowerCase().includes('optimiz')) return this.t('optimizing_transcript');
        if (msg.includes('摘要') || msg.toLowerCase().includes('summar')) return this.t('generating_summary');
        if (msg.includes('完成') || msg.toLowerCase().includes('complet')) return this.t('completed');
        if (msg.includes('准备') || msg.toLowerCase().includes('prepar')) return this.t('preparing');
        return msg;
    }
    
    renderTaskQueue() {
        this.taskListContainer.innerHTML = '';
        
        this.taskQueue.forEach((task, index) => {
            const el = document.createElement('div');
            el.style.border = '1px solid var(--border-color)';
            el.style.padding = '15px';
            el.style.borderRadius = '8px';
            el.style.display = 'flex';
            el.style.flexDirection = 'column';
            el.style.gap = '10px';
            el.style.backgroundColor = task.status === 'completed' ? '#f8fff8' : (task.status === 'error' ? '#fff8f8' : '#fff');
            el.dataset.taskId = task.realId || task.id;
            
            // Header: URL and Checkbox
            const headerRow = document.createElement('div');
            headerRow.style.display = 'flex';
            headerRow.style.justifyContent = 'space-between';
            headerRow.style.alignItems = 'center';
            
            const leftContainer = document.createElement('div');
            leftContainer.style.display = 'flex';
            leftContainer.style.alignItems = 'center';
            leftContainer.style.gap = '10px';
            
            const title = document.createElement('strong');
            // If completed, show video title, else show URL
            title.textContent = (task.result && task.result.video_title) ? task.result.video_title : task.url;
            title.className = 'task-title';
            leftContainer.appendChild(title);
            
            headerRow.appendChild(leftContainer);
            
            // View Results button or status badge on the right
            if (task.status === 'completed') {
                const viewBtn = document.createElement('button');
                viewBtn.className = 'btn btn-info';
                viewBtn.style.height = '30px';
                viewBtn.style.padding = '0 10px';
                viewBtn.style.minWidth = 'auto';
                viewBtn.style.fontSize = '12px';
                viewBtn.innerHTML = '<i class="fas fa-eye"></i> View';
                viewBtn.onclick = () => this.showTaskResults(task);
                headerRow.appendChild(viewBtn);
            } else {
                const statusBadge = document.createElement('span');
                statusBadge.textContent = task.status === 'queued' ? this.t('queued') : (task.status === 'error' ? 'Error' : `${task.progress}%`);
                statusBadge.style.fontSize = '12px';
                statusBadge.style.fontWeight = 'bold';
                statusBadge.style.color = task.status === 'error' ? 'var(--danger-color)' : 'var(--primary-color)';
                headerRow.appendChild(statusBadge);
            }
            
            el.appendChild(headerRow);
            
            // Progress bar
            if (task.status !== 'completed' && task.status !== 'error') {
                const barContainer = document.createElement('div');
                barContainer.className = 'progress-bar';
                barContainer.style.marginBottom = '0';
                
                const fill = document.createElement('div');
                fill.className = 'progress-fill';
                fill.style.width = `${task.progress}%`;
                barContainer.appendChild(fill);
                
                const msg = document.createElement('div');
                msg.className = 'progress-message';
                msg.textContent = task.message;
                
                el.appendChild(barContainer);
                el.appendChild(msg);
            } else if (task.status === 'error') {
                const msg = document.createElement('div');
                msg.className = 'progress-message';
                msg.style.color = 'var(--danger-color)';
                msg.textContent = task.message;
                el.appendChild(msg);
            }
            
            // 如果当前有正在预览的任务，高亮显示
            if (this.currentViewTaskId && task.realId && task.realId === this.currentViewTaskId) {
                el.classList.add('task-previewed');
            }
            
            this.taskListContainer.appendChild(el);
        });
        
        this.updateBatchDownloadButton();
    }
    
    updateQueuePauseButton() {
        if (!this.pauseQueueBtn) return;
        const hasTasks = this.taskQueue.length > 0;
        this.pauseQueueBtn.style.display = hasTasks ? 'inline-flex' : 'none';
        
        const labelSpan = this.pauseQueueBtn.querySelector('span');
        if (labelSpan) {
            labelSpan.textContent = this.isQueuePaused ? this.t('resume_queue') : this.t('pause_queue');
        }
    }
    
    updateBatchDownloadLabel() {
        if (!this.batchDownloadText || !this.batchDownloadBtn) return;
        if (!this.batchDownloadBtn.style.display || this.batchDownloadBtn.style.display === 'none') return;
        
        if (this.isBatchSelecting) {
            this.batchDownloadText.textContent =
                this.currentLanguage === 'zh' ? '确认下载选中' : 'Download Selected';
        } else {
            this.batchDownloadText.textContent = this.t('batch_download');
        }
    }
    
    highlightCurrentTaskCard(taskId) {
        if (!this.taskListContainer || !taskId) return;
        const cards = this.taskListContainer.querySelectorAll('div[data-task-id]');
        cards.forEach(card => {
            card.classList.toggle('task-previewed', card.dataset.taskId === taskId);
        });
    }
    
    updateBatchDownloadButton() {
        const hasCompleted = this.taskQueue.some(t => t.status === 'completed');
        if (this.batchDownloadBtn) {
            this.batchDownloadBtn.style.display = hasCompleted ? 'inline-flex' : 'none';
        }
        this.updateQueuePauseButton();
        if (!hasCompleted) {
            this.isBatchSelecting = false;
        }
        this.updateBatchDownloadLabel();
    }
    
    showTaskResults(task) {
        if (!task.result) return;
        const res = task.result;
        
        // Setup current view taskId for single downloads
        this.currentViewTaskId = task.realId;
        
        this.scriptContent.innerHTML = res.script ? marked.parse(res.script) : '';
        this.summaryContent.innerHTML = res.summary ? marked.parse(res.summary) : '';
        
        const shouldShowTranslation = res.translation && res.detected_language !== res.summary_language;
        
        if (shouldShowTranslation) {
            this.translationTabBtn.style.display = 'inline-block';
            this.translationTabBtn.style.visibility = 'visible';
            this.downloadTranslationBtn.style.display = 'inline-flex';
            this.translationContent.innerHTML = marked.parse(res.translation);
        } else {
            this.translationTabBtn.style.display = 'none';
            this.downloadTranslationBtn.style.display = 'none';
        }
        
        // Also if no summary was generated (fallback case)
        if (!res.summary) {
            document.querySelector('[data-tab="summary"]').style.display = 'none';
            this.downloadSummaryBtn.style.display = 'none';
        } else {
            document.querySelector('[data-tab="summary"]').style.display = 'inline-block';
            this.downloadSummaryBtn.style.display = 'inline-flex';
        }
        
        // 设置结果标题，标明当前内容来源
        const titleContainer = document.querySelector('.video-title-container');
        if (titleContainer) {
            titleContainer.innerHTML = '';
            const titleEl = document.createElement('h2');
            titleEl.className = 'video-title';
            titleEl.textContent = res.video_title || task.url || '';
            titleContainer.appendChild(titleEl);
            
            if (task.url) {
                const linkEl = document.createElement('a');
                linkEl.href = task.url;
                linkEl.target = '_blank';
                linkEl.rel = 'noopener noreferrer';
                linkEl.style.display = 'block';
                linkEl.style.fontSize = '13px';
                linkEl.style.color = 'var(--text-muted)';
                linkEl.textContent = task.url;
                titleContainer.appendChild(linkEl);
            }
        }
        
        this.resultsSection.style.display = 'block';
        this.resultsSection.scrollIntoView({ behavior: 'smooth' });
        
        // Reset tabs to Script
        this.switchTab('script');
        this.highlightCurrentTaskCard(task.realId);
        
        if (window.Prism) {
            Prism.highlightAll();
        }
    }
    
    switchTab(tabName) {
        this.tabButtons.forEach(btn => btn.classList.remove('active'));
        this.tabContents.forEach(content => content.classList.remove('active'));
        
        const activeButton = document.querySelector(`[data-tab="${tabName}"]`);
        const activeContent = document.getElementById(`${tabName}Tab`);
        
        if (activeButton && activeContent) {
            activeButton.classList.add('active');
            activeContent.classList.add('active');
        }
    }
    
    async downloadFile(fileType) {
        if (!this.currentViewTaskId) return;
        
        const taskObj = this.tasksData[this.currentViewTaskId];
        if (!taskObj || !taskObj.result) return;
        const taskData = taskObj.result;
        
        try {
            let filename;
            switch(fileType) {
                case 'script':
                    filename = taskData.script_path ? taskData.script_path.split('/').pop() : `transcript_${taskData.short_id}.md`;
                    break;
                case 'summary':
                    filename = taskData.summary_path ? taskData.summary_path.split('/').pop() : `summary_${taskData.short_id}.md`;
                    break;
                case 'translation':
                    filename = taskData.translation_path ? taskData.translation_path.split('/').pop() : `translation_${taskData.short_id}.md`;
                    break;
            }
            
            const encodedFilename = encodeURIComponent(filename);
            const link = document.createElement('a');
            link.href = `${this.apiBase}/download/${encodedFilename}`;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Download err:', error);
            this.showError(this.t('error_download_failed') + error.message);
        }
    }
    
    async downloadBatch() {
        // 直接打包所有已完成任务，无需单独勾选
        const completedTaskIds = this.taskQueue
            .filter(t => t.status === 'completed' && t.realId)
            .map(t => t.realId);
        
        if (completedTaskIds.length === 0) {
            const msg = this.currentLanguage === 'zh'
                ? '当前没有已完成的任务可供打包下载。'
                : 'There are no completed tasks to download.';
            alert(msg);
            return;
        }
        
        try {
            const formData = new FormData();
            completedTaskIds.forEach(id => formData.append('task_ids', id));
            
            const response = await fetch(`${this.apiBase}/download-batch`, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error('Batch download failed on server.');
            }
            
            // Get the ZIP blob
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `AI-Scribe-Batch-${Date.now()}.zip`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            
        } catch (err) {
            console.error(err);
            const msg = this.currentLanguage === 'zh'
                ? `批量下载失败：${err.message}`
                : 'Failed to download batch: ' + err.message;
            alert(msg);
        }
    }
    
    toggleQueuePause() {
        this.isQueuePaused = !this.isQueuePaused;
        this.updateQueuePauseButton();
        // 从暂停切回继续时，尝试继续处理队列
        if (!this.isQueuePaused) {
            this.processQueue();
        }
    }
    
    showError(message) {
        this.errorMessage.textContent = message;
        this.errorAlert.style.display = 'block';
        setTimeout(() => this.hideError(), 5000);
    }
    
    hideError() {
        this.errorAlert.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.transcriber = new VideoTranscriber();
});
