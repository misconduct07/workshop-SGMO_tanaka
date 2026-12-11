package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestHandlerServesEmbeddedPagesAndAssets(t *testing.T) {
	handler, err := newHandler()
	if err != nil {
		t.Fatalf("newHandler() error = %v", err)
	}

	tests := []struct {
		name        string
		path        string
		contentType string
		wantBody    string
	}{
		{
			name:        "index page",
			path:        "/",
			contentType: "text/html",
			wantBody:    "id=\"timer-display\"",
		},
		{
			name:        "stylesheet",
			path:        "/static/css/app.css",
			contentType: "text/css",
			wantBody:    "background",
		},
		{
			name:        "timer module",
			path:        "/static/js/timer.js",
			contentType: "text/javascript",
			wantBody:    "advanceTimer",
		},
		{
			name:        "application module",
			path:        "/static/js/app.js",
			contentType: "text/javascript",
			wantBody:    "loadAppData",
		},
		{
			name:        "presentation module",
			path:        "/static/js/presentation.js",
			contentType: "text/javascript",
			wantBody:    "formatTimerDisplay",
		},
		{
			name:        "storage module",
			path:        "/static/js/storage.js",
			contentType: "text/javascript",
			wantBody:    "loadAppData",
		},
		{
			name:        "statistics module",
			path:        "/static/js/stats.js",
			contentType: "text/javascript",
			wantBody:    "getTodayStats",
		},
		{
			name:        "favicon",
			path:        "/static/favicon.svg",
			contentType: "image/svg+xml",
			wantBody:    "<svg",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, tt.path, nil))

			if response.Code != http.StatusOK {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusOK)
			}
			if got := response.Header().Get("Content-Type"); !strings.HasPrefix(got, tt.contentType) {
				t.Errorf("Content-Type = %q, want prefix %q", got, tt.contentType)
			}
			if !strings.Contains(response.Body.String(), tt.wantBody) {
				t.Errorf("response body does not contain %q", tt.wantBody)
			}
		})
	}
}

func TestHandlerReturnsNotFoundForUnknownPage(t *testing.T) {
	handler, err := newHandler()
	if err != nil {
		t.Fatalf("newHandler() error = %v", err)
	}

	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/unknown", nil))

	if response.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusNotFound)
	}
}

func TestHandlerReturnsNotFoundForMissingStaticAsset(t *testing.T) {
	handler, err := newHandler()
	if err != nil {
		t.Fatalf("newHandler() error = %v", err)
	}

	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/static/js/missing.js", nil))

	if response.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusNotFound)
	}
}

func TestHandlerRejectsUnsupportedMethods(t *testing.T) {
	handler, err := newHandler()
	if err != nil {
		t.Fatalf("newHandler() error = %v", err)
	}

	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodPost, "/", nil))

	if response.Code != http.StatusMethodNotAllowed {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusMethodNotAllowed)
	}
}

func TestIndexContainsMockTimerAndDailyStats(t *testing.T) {
	handler, err := newHandler()
	if err != nil {
		t.Fatalf("newHandler() error = %v", err)
	}

	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/", nil))
	body := response.Body.String()

	for _, text := range []string{"作業中", "25:00", "開始", "リセット", "今日の進捗", "0分"} {
		if !strings.Contains(body, text) {
			t.Errorf("index body does not contain %q", text)
		}
	}
}

func TestIndexIncludesAccessibleTimerControlsAndAnnouncements(t *testing.T) {
	handler, err := newHandler()
	if err != nil {
		t.Fatalf("newHandler() error = %v", err)
	}

	response := httptest.NewRecorder()
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/", nil))
	body := response.Body.String()

	for _, attribute := range []string{
		`aria-labelledby="app-title"`,
		`role="group" aria-label="タイマー操作"`,
		`id="timer-announcement" role="status" aria-live="polite"`,
		`id="app-notice" role="status" aria-live="polite"`,
	} {
		if !strings.Contains(body, attribute) {
			t.Errorf("index body does not contain %q", attribute)
		}
	}
}
