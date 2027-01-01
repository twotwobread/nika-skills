package cli

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"testing"

	"github.com/twotwobread/nika-skills/internal/resources"
)

func TestSkillLifecycleAndWikiAlias(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(home, "config"))
	run := func(args ...string) (int, []byte) {
		t.Helper()
		var out, diagnostic bytes.Buffer
		code := Run(args, "0.4.0", &out, &diagnostic)
		return code, out.Bytes()
	}
	if code, _ := run("update"); code != 1 {
		t.Fatalf("update before init: %d", code)
	}
	if code, _ := run("status", "extra"); code != 2 {
		t.Fatalf("invalid status args: %d", code)
	}
	root := filepath.Join(t.TempDir(), "vault")
	if code, _ := run("wiki", "init", "--vault", root, "--create"); code != 0 {
		t.Fatalf("wiki init: %d", code)
	}
	if code, _ := run("update"); code != 0 {
		t.Fatalf("update: %d", code)
	}
	code, output := run("status")
	var statuses []resources.SkillStatus
	if err := json.Unmarshal(output, &statuses); err != nil {
		t.Fatal(err)
	}
	wantNames := []string{"analyze-job-description", "apply-job", "architecture-diagram", "build-learning-materials", "career", "knowledge-lookup", "learning-capture", "project-collaboration", "project-coordinator", "technical-explainer", "verify", "write-portfolio", "write-resume"}
	if code != 0 || len(statuses) != len(wantNames) {
		t.Fatalf("status: %d %s", code, output)
	}
	sort.Slice(statuses, func(i, j int) bool { return statuses[i].Name < statuses[j].Name })
	for i, s := range statuses {
		if s.Name != wantNames[i] || s.State != "current" {
			t.Fatalf("skill not current: %+v", s)
		}
	}
	path := filepath.Join(home, ".agents/skills/learning-capture/SKILL.md")
	if err := os.WriteFile(path, []byte("local edit"), 0600); err != nil {
		t.Fatal(err)
	}
	if code, _ := run("update"); code != 1 {
		t.Fatalf("local conflict: %d", code)
	}
}
