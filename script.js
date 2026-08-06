const urlInput = document.getElementById('mediaUrl');
const downloadBtn = document.getElementById('downloadBtn');
const pasteBtn = document.getElementById('pasteBtn');
const resultContainer = document.getElementById('resultContainer');

downloadBtn.addEventListener('click', downloadMedia);

urlInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        downloadMedia();
    }
});

pasteBtn.addEventListener('click', async function() {
    try {
        const text = await navigator.clipboard.readText();
        if (text) {
            urlInput.value = text;
            urlInput.focus();
        }
    } catch (err) {
        urlInput.focus();
        urlInput.select();
        document.execCommand('paste');
    }
});

function generateRandomId() {
    return Math.floor(1000 + Math.random() * 9000);
}

async function downloadMedia() {
    const url = urlInput.value.trim();

    if (!url) {
        showError('Masukkan URL Instagram terlebih dahulu');
        return;
    }

    if (!url.includes('instagram.com')) {
        showError('URL tidak valid. Gunakan link dari Instagram.com');
        return;
    }

    downloadBtn.disabled = true;
    downloadBtn.innerHTML = '<span class="spinner"></span><span>Memproses...</span>';

    resultContainer.classList.remove('active');
    resultContainer.innerHTML = '<div class="loading">Menganalisis URL Instagram...</div>';
    resultContainer.classList.add('active');

    try {
        const response = await fetch(`/api/instagram?url=${encodeURIComponent(url)}`);
        const data = await response.json();

        if (!data.status) {
            showError(data.error || 'Gagal memproses konten. Coba lagi.');
            resetButton();
            return;
        }

        buildResult(data);
    } catch (error) {
        showError('Gagal terhubung ke server. Coba lagi nanti.');
        resetButton();
    }
}

function buildResult(data) {
    const result = data.result;

    if (result.media && result.media.slides && result.media.slides.length > 1) {
        showSlideResult(result);
    } else if (result.media && result.media.videos && result.media.videos.length > 0) {
        showVideoResult(result);
    } else if (result.media && result.media.slides && result.media.slides[0] && result.media.slides[0].images && result.media.slides[0].images.length > 0) {
        showSingleImageResult(result);
    } else {
        showError('Tidak ada media yang ditemukan.');
        resetButton();
    }
}

function scrollToResult() {
    const resultContainer = document.getElementById('resultContainer');
    if (resultContainer) {
        const yOffset = -80;
        const y = resultContainer.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
    }
}

function showVideoResult(data) {
    const randomId = generateRandomId();
    const videoUrl = data.media.videos[0].url;
    const videoFilename = `instagramdl.web.id.${randomId}.mp4`;

    let html = '<div class="media-preview">';
    html += '<div class="platform-header"><span>Instagram Video</span></div>';

    if (data.author && data.author.username) {
        html += `<div class="author-name">@${escapeHtml(data.author.username)}</div>`;
    }

    if (data.metadata && data.metadata.caption) {
        html += `<div class="video-desc">${escapeHtml(data.metadata.caption)}</div>`;
    }

    html += '<div class="thumbnail-container">';
    html += '<div class="video-preview-loading">';
    html += '<div class="preview-spinner"></div>';
    html += '<p class="preview-loading-text">Loading preview...</p>';
    html += '</div>';
    html += `<video src="${escapeHtml(videoUrl)}" muted autoplay playsinline loop preload="auto" controlsList="nodownload nofullscreen noremoteplayback" disablePictureInPicture></video>`;
    html += '</div>';

    html += '<div class="download-options">';
    html += `<a href="${escapeHtml(videoUrl)}" class="download-option-btn" download="${videoFilename}">Download Video</a>`;
    html += '</div>';
    html += '</div>';

    resultContainer.innerHTML = html;
    resultContainer.classList.add('active');

    const videoElement = resultContainer.querySelector('video');
    const previewLoading = resultContainer.querySelector('.video-preview-loading');
    const thumbnailContainer = resultContainer.querySelector('.thumbnail-container');

    if (videoElement && previewLoading && thumbnailContainer) {
        videoElement.addEventListener('loadedmetadata', function() {
            if (videoElement.videoWidth > videoElement.videoHeight) {
                thumbnailContainer.classList.add('landscape');
                thumbnailContainer.classList.remove('portrait');
            } else {
                thumbnailContainer.classList.add('portrait');
                thumbnailContainer.classList.remove('landscape');
            }
        });

        videoElement.addEventListener('loadeddata', function() {
            previewLoading.style.display = 'none';
            videoElement.play().catch(function() {});
        });

        videoElement.addEventListener('canplay', function() {
            previewLoading.style.display = 'none';
        });

        videoElement.addEventListener('playing', function() {
            previewLoading.style.display = 'none';
        });

        videoElement.addEventListener('error', function() {
            previewLoading.style.display = 'none';
        });

        videoElement.addEventListener('waiting', function() {
            previewLoading.style.display = 'flex';
        });
    }

    resetButton();
    scrollToResult();
}

function showSingleImageResult(data) {
    const randomId = generateRandomId();
    const imageUrl = data.media.slides[0].images[0].url;

    let html = '<div class="media-preview">';
    html += '<div class="platform-header"><span>Instagram Photo</span></div>';

    if (data.author && data.author.username) {
        html += `<div class="author-name">@${escapeHtml(data.author.username)}</div>`;
    }

    if (data.metadata && data.metadata.caption) {
        html += `<div class="video-desc">${escapeHtml(data.metadata.caption)}</div>`;
    }

    html += '<div class="thumbnail-container" style="max-width:400px;">';
    html += `<img src="${escapeHtml(imageUrl)}" alt="Instagram photo" loading="lazy" referrerpolicy="no-referrer">`;
    html += '</div>';

    html += '<div class="download-options">';
    html += `<a href="${escapeHtml(imageUrl)}" class="download-option-btn" download="instagramdl.web.id.${randomId}.jpg">Download Photo</a>`;
    html += '</div>';
    html += '</div>';

    resultContainer.innerHTML = html;
    resultContainer.classList.add('active');

    resetButton();
    scrollToResult();
}

function showSlideResult(data) {
    const randomId = generateRandomId();

    let html = '<div class="media-preview">';
    html += '<div class="platform-header"><span>Instagram Slideshow</span></div>';

    if (data.author && data.author.username) {
        html += `<div class="author-name">@${escapeHtml(data.author.username)}</div>`;
    }

    if (data.metadata && data.metadata.caption) {
        html += `<div class="video-desc">${escapeHtml(data.metadata.caption)}</div>`;
    }

    data.media.slides.forEach((slide, index) => {
        if (slide.images && slide.images.length > 0) {
            slide.images.forEach((image, imgIndex) => {
                html += '<div class="slide-image-container">';
                html += `<img src="${escapeHtml(image.url)}" alt="Slide ${index + 1} - Image ${imgIndex + 1}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';">`;
                html += `<button onclick="downloadImageDirect('${escapeHtml(image.url)}', 'instagramdl.web.id.slide-${index + 1}-${imgIndex + 1}.jpg')" class="download-link">Download Image ${index + 1}-${imgIndex + 1}</button>`;
                html += '</div>';
            });
        }
    });

    html += '</div>';

    resultContainer.innerHTML = html;
    resultContainer.classList.add('active');

    resetButton();
    scrollToResult();
}

function downloadImageDirect(imageUrl, filename) {
    const button = window.event && window.event.target;
    const originalText = button ? button.innerHTML : 'Download';

    if (button) {
        button.innerHTML = '<span class="spinner"></span> Downloading...';
        button.disabled = true;
    }

    fetch(imageUrl, {
        headers: {
            'Referer': 'https://www.instagram.com/'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        return response.blob();
    })
    .then(blob => {
        const blobUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(blobUrl);

        if (button) {
            button.innerHTML = originalText;
            button.disabled = false;
        }
    })
    .catch(error => {
        console.error('Download error:', error);
        window.open(imageUrl, '_blank');

        if (button) {
            button.innerHTML = 'Download Image (Opened in new tab)';
            button.disabled = false;
        }
    });
}

function showError(message) {
    resultContainer.innerHTML = `<div class="error-msg">${escapeHtml(message)}</div>`;
    resultContainer.classList.add('active');
    scrollToResult();
}

function resetButton() {
    downloadBtn.disabled = false;
    downloadBtn.innerHTML = '<span>Download</span>';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}