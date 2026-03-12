package main

import (
	"bytes"
	"fmt"
	"io/ioutil"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

// Result represents execution result
type Result struct {
	Passed       bool   `json:"passed"`
	Score        int    `json:"score"`
	TotalPoints  int    `json:"total_points"`
	Message      string `json:"message"`
	Output       string `json:"output"`
	TimeUsed     string `json:"time_used"`
	MemoryUsed   string `json:"memory_used"`
	IsTestResult bool   `json:"is_test_result"`
}

// TestCase represents a single test case
type TestCase struct {
	Input    string `json:"input"`
	Output   string `json:"output"`
	IsHidden bool   `json:"is_hidden"`
}

func formatDuration(d time.Duration) string {
	if d == 0 {
		return "0ms"
	}
	ms := float64(d.Nanoseconds()) / 1e6
	if ms < 10 {
		return fmt.Sprintf("%.2fms", ms)
	}
	return fmt.Sprintf("%dms", int(ms))
}

// ExecuteCode runs code with custom input (test mode)
func ExecuteCode(code, input, language string) Result {
	lang, exists := SupportedLanguages[language]
	if !exists {
		return Result{Message: fmt.Sprintf("Unsupported language: %s", language), IsTestResult: true}
	}

	tmpDir, _ := ioutil.TempDir("", "exec-*")
	defer os.RemoveAll(tmpDir)

	mainFile := filepath.Join(tmpDir, "main"+lang.Extension)
	if err := ioutil.WriteFile(mainFile, []byte(code), 0644); err != nil {
		return Result{Message: "Failed to write code: " + err.Error(), IsTestResult: true}
	}

	var runFile string

	if lang.Compiler != "" && lang.CompileCmd != "" {
		outputFile := filepath.Join(tmpDir, "main")
		compileCmd := strings.NewReplacer(
			"{{output}}", outputFile,
			"{{input}}", mainFile,
		).Replace(lang.CompileCmd)

		parts := strings.Fields(compileCmd)
		cmd := exec.Command(parts[0], parts[1:]...)
		cmd.Dir = tmpDir

		if out, err := cmd.CombinedOutput(); err != nil {
			return Result{Message: "Compile Error: " + string(out), IsTestResult: true}
		}
		runFile = outputFile
	} else {
		runFile = mainFile
	}

	runCmd := strings.NewReplacer(
		"{{output}}", runFile,
		"{{input}}", mainFile,
		"{{workdir}}", tmpDir,
	).Replace(lang.RunCmd)

	parts := strings.Fields(runCmd)
	cmd := exec.Command(parts[0], parts[1:]...)
	cmd.Dir = tmpDir
	cmd.Stdin = strings.NewReader(input)

	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	timeout := time.After(5 * time.Second)
	done := make(chan error, 1)
	start := time.Now()

	go func() { done <- cmd.Run() }()

	select {
	case <-timeout:
		if cmd.Process != nil {
			cmd.Process.Kill()
		}
		return Result{Message: "Execution Timeout (5s)", Output: stdout.String(), TimeUsed: "5000ms", IsTestResult: true}
	case err := <-done:
		duration := time.Since(start)
		if cmd.ProcessState != nil {
			duration = cmd.ProcessState.UserTime()
		}

		if err != nil {
			return Result{Message: "Runtime Error: " + stderr.String(), Output: stdout.String(), TimeUsed: formatDuration(duration), IsTestResult: true}
		}
		return Result{Passed: true, Message: "Test Run Successful", Output: stdout.String(), TimeUsed: formatDuration(duration), MemoryUsed: "< 1MB", IsTestResult: true}
	}
}

// SubmitCode runs code against all test cases (submit mode)
func SubmitCode(code, language string, testCases []TestCase, points int) Result {
	lang, exists := SupportedLanguages[language]
	if !exists {
		return Result{Message: fmt.Sprintf("Unsupported language: %s", language), IsTestResult: false}
	}

	tmpDir, _ := ioutil.TempDir("", "submit-*")
	defer os.RemoveAll(tmpDir)

	mainFile := filepath.Join(tmpDir, "main"+lang.Extension)
	if err := ioutil.WriteFile(mainFile, []byte(code), 0644); err != nil {
		return Result{Message: "Failed to write code", IsTestResult: false}
	}

	var runFile string
	if lang.Compiler != "" && lang.CompileCmd != "" {
		outputFile := filepath.Join(tmpDir, "main")
		compileCmd := strings.NewReplacer(
			"{{output}}", outputFile,
			"{{input}}", mainFile,
		).Replace(lang.CompileCmd)

		parts := strings.Fields(compileCmd)
		cmd := exec.Command(parts[0], parts[1:]...)
		cmd.Dir = tmpDir

		if out, err := cmd.CombinedOutput(); err != nil {
			return Result{Message: "Compile Error: " + string(out), IsTestResult: false}
		}
		runFile = outputFile
	} else {
		runFile = mainFile
	}

	passedCount := 0
	totalCases := len(testCases)
	var finalOutput string
	maxTime := time.Duration(0)

	for i, tc := range testCases {
		runCmd := strings.NewReplacer(
			"{{output}}", runFile,
			"{{input}}", mainFile,
			"{{workdir}}", tmpDir,
		).Replace(lang.RunCmd)

		parts := strings.Fields(runCmd)
		cmd := exec.Command(parts[0], parts[1:]...)
		cmd.Dir = tmpDir
		cmd.Stdin = strings.NewReader(tc.Input)

		var stdout, stderr bytes.Buffer
		cmd.Stdout = &stdout
		cmd.Stderr = &stderr

		start := time.Now()
		err := cmd.Run()
		duration := time.Since(start)
		if cmd.ProcessState != nil {
			duration = cmd.ProcessState.UserTime()
		}

		if duration > maxTime {
			maxTime = duration
		}

		if err == nil {
			actual := strings.TrimSpace(strings.ReplaceAll(stdout.String(), "\r\n", "\n"))
			expected := strings.TrimSpace(strings.ReplaceAll(tc.Output, "\r\n", "\n"))
			if actual == expected {
				passedCount++
			} else if !tc.IsHidden {
				finalOutput = fmt.Sprintf("Failed on public test case %d.\nInput: %s\nExpected: %s\nActual: %s", i+1, tc.Input, expected, actual)
			}
		} else if !tc.IsHidden {
			finalOutput = fmt.Sprintf("Runtime Error on test case %d: %s", i+1, stderr.String())
		}
	}

	score := int(float64(passedCount) / float64(totalCases) * float64(points))
	message := fmt.Sprintf("Passed %d/%d test cases.", passedCount, totalCases)

	return Result{
		Passed:       passedCount == totalCases,
		Score:        score,
		TotalPoints:  points,
		Message:      message,
		Output:       finalOutput,
		TimeUsed:     formatDuration(maxTime),
		MemoryUsed:   "< 1MB",
		IsTestResult: false,
	}
}
