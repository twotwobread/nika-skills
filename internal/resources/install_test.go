package resources

import (
	"errors"
	"os"
	"path/filepath"
	"testing"
)

func TestInstallRepeatableAndShared(t *testing.T) {
	home, root := t.TempDir(), t.TempDir()
	files, err := Plan(home, root, "/local/config.json", []string{"pi", "codex"})
	if err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := Install(files); err != nil {
			t.Fatal(err)
		}
	}
	skill := filepath.Join(home, ".agents", "skills", "learning-capture", "SKILL.md")
	if data, err := os.ReadFile(skill); err != nil || len(data) == 0 {
		t.Fatalf("skill unavailable: %v", err)
	}
	if _, err := os.Stat(filepath.Join(root, "templates", "learning-note.md")); err != nil {
		t.Fatal(err)
	}
	entries, err := os.ReadDir(filepath.Dir(filepath.Dir(skill)))
	if err != nil {
		t.Fatal(err)
	}
	want := []string{"analyze-job-description", "apply-job", "architecture-diagram", "build-learning-materials", "career", "knowledge-lookup", "learning-capture", "project-collaboration", "project-coordinator", "technical-explainer", "verify", "write-portfolio", "write-resume"}
	if len(entries) != len(want) {
		t.Fatalf("shared skills: got %d want %d", len(entries), len(want))
	}
	for i, name := range want {
		if entries[i].Name() != name || !entries[i].IsDir() {
			t.Fatalf("expected skill directory %s, got %s", name, entries[i].Name())
		}
	}
	for _, path := range []string{
		filepath.Join(home, ".agents/skills/analyze-job-description/SKILL.md"),
		filepath.Join(home, ".agents/skills/apply-job/SKILL.md"),
		filepath.Join(home, ".agents/skills/apply-job/scripts/plan.mjs"),
		filepath.Join(home, ".agents/skills/analyze-job-description/assets/jd-snapshot.md"),
		filepath.Join(home, ".agents/skills/analyze-job-description/assets/jd-analysis.md"),
		filepath.Join(home, ".agents/skills/verify/assets/VERIFY.md"),
		filepath.Join(home, ".agents/skills/project-coordinator/references/reporting.md"),
		filepath.Join(home, ".agents/skills/project-coordinator/references/visualization.md"),
		filepath.Join(home, ".agents/skills/project-coordinator/assets/progress-report.md"),
		filepath.Join(home, ".agents/skills/project-coordinator/assets/decision-report.md"),
		filepath.Join(home, ".agents/skills/project-coordinator/assets/completion-report.md"),
		filepath.Join(home, ".agents/skills/technical-explainer/SKILL.md"),
		filepath.Join(home, ".agents/skills/technical-explainer/references/examples.md"),
		filepath.Join(home, ".agents/skills/architecture-diagram/SKILL.md"),
		filepath.Join(home, ".agents/skills/architecture-diagram/references/examples.md"),
		filepath.Join(home, ".agents/skills/build-learning-materials/SKILL.md"),
		filepath.Join(home, ".agents/skills/build-learning-materials/scripts/create-course.mjs"),
		filepath.Join(home, ".agents/skills/build-learning-materials/assets/studio/build.py"),
		filepath.Join(home, ".agents/skills/build-learning-materials/assets/studio/runtime/feedback.js"),
		filepath.Join(home, ".agents/skills/career/SKILL.md"),
		filepath.Join(home, ".agents/skills/write-portfolio/SKILL.md"),
		filepath.Join(home, ".agents/skills/write-resume/SKILL.md"),
		filepath.Join(home, ".agents/skills/knowledge-lookup/SKILL.md"),
		filepath.Join(home, ".agents/skills/learning-capture/references/session-guidance.md"),
	} {
		if data, err := os.ReadFile(path); err != nil || len(data) == 0 {
			t.Fatalf("missing bundled resource: %s %v", path, err)
		}
	}
}

func TestConflictPreflightPreservesAllFiles(t *testing.T) {
	home, root := t.TempDir(), t.TempDir()
	files, err := Plan(home, root, "/config.json", []string{"pi"})
	if err != nil {
		t.Fatal(err)
	}
	conflict := files[len(files)-1]
	if err := os.MkdirAll(filepath.Dir(conflict.Path), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(conflict.Path, []byte("user edit"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := Install(files); !errors.Is(err, ErrConflict) {
		t.Fatalf("expected conflict: %v", err)
	}
	data, _ := os.ReadFile(conflict.Path)
	if string(data) != "user edit" {
		t.Fatal("user file overwritten")
	}
	if _, err := os.Stat(files[0].Path); !errors.Is(err, os.ErrNotExist) {
		t.Fatal("wrote before preflight completed")
	}
}

func TestNoAgentAndInvalidAgent(t *testing.T) {
	files, err := Plan(t.TempDir(), t.TempDir(), "/config", nil)
	if err != nil {
		t.Fatal(err)
	}
	if len(files) != 1 {
		t.Fatal("no-agent selection must install only template")
	}
	if _, err := Plan(t.TempDir(), t.TempDir(), "/config", []string{"unknown"}); !errors.Is(err, ErrInvalidAgent) {
		t.Fatalf("invalid agent accepted: %v", err)
	}
}

func TestRejectSymlinkParent(t *testing.T) {
	home, root, outside := t.TempDir(), t.TempDir(), t.TempDir()
	if err := os.Symlink(outside, filepath.Join(home, ".agents")); err != nil {
		t.Fatal(err)
	}
	files, err := Plan(home, root, "/config", []string{"codex"})
	if err != nil {
		t.Fatal(err)
	}
	if err := Install(files); !errors.Is(err, ErrConflict) {
		t.Fatalf("symlink accepted: %v", err)
	}
	entries, _ := os.ReadDir(outside)
	if len(entries) != 0 {
		t.Fatal("wrote through symlink")
	}
}

func TestAllowsSymlinkOutsideManagedRoots(t *testing.T) {
	parent := t.TempDir()
	real := filepath.Join(parent, "real")
	if err := os.Mkdir(real, 0755); err != nil {
		t.Fatal(err)
	}
	alias := filepath.Join(parent, "alias")
	if err := os.Symlink(real, alias); err != nil {
		t.Fatal(err)
	}
	home := filepath.Join(alias, "home")
	root := filepath.Join(alias, "vault")
	files, err := Plan(home, root, "/config", []string{"codex"})
	if err != nil {
		t.Fatal(err)
	}
	if err := Install(files); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(root, "templates", "learning-note.md")); err != nil {
		t.Fatal(err)
	}
}

func TestInstallAcceptsTrailingSeparatorInManagedRoot(t *testing.T) {
	root := filepath.Join(t.TempDir(), "vault") + string(filepath.Separator)
	files, err := Plan(t.TempDir(), root, "/config", nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := Install(files); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(root, "templates", "learning-note.md")); err != nil {
		t.Fatal(err)
	}
}
