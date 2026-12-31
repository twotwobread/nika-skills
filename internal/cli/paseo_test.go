package cli

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

// Only the external daemon CLI is simulated. Store its JSON argument verbatim
// so quoting, unrelated fields, and writes on refused paths are observable.
func profileFixture(t *testing.T) (string, []string) {
	t.Helper()
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(home, "config"))
	t.Setenv("PASEO_HOME", home)
	t.Setenv("PATH", home)
	t.Setenv("FAIL_AT", "")
	fake := `#!/bin/sh
[ "$1" = daemon ] && [ "$2" = config ] && [ "$4" = daemon.agentProfiles ] || exit 9
cd "$PASEO_HOME" || exit 10
echo "$3" >> calls
[ "$FAIL_AT" != "$3" ] || exit 8
case "$3" in
 get)
 if [ -f profiles ]; then
   IFS= read -r data < profiles || :
   printf '{"path":"daemon.agentProfiles","set":true,"value":%s}\n' "$data"
 else
   echo '{"path":"daemon.agentProfiles","set":false}'
 fi ;;
 set)
 [ "$#" = 5 ] && [ -f .agents/skills/project-coordinator/SKILL.md ] || exit 7
 echo written >> writes
 if [ "$FAIL_AT" != verify ]; then printf '%s' "$5" > profiles; fi
 echo '{"action":"saved","applied":false}' ;;
 *) exit 12 ;;
esac`
	if err := os.WriteFile(filepath.Join(home, "paseo"), []byte(fake), 0755); err != nil {
		t.Fatal(err)
	}
	return home, []string{"init", "--vault", filepath.Join(home, "vault"), "--create"}
}

func TestProfileOptInAndPreservation(t *testing.T) {
	home, args := profileFixture(t)
	run := func(code int, a ...string) {
		t.Helper()
		var out, diag bytes.Buffer
		if got := Run(a, "dev", &out, &diag); got != code {
			t.Fatalf("exit %d, expected %d: %s", got, code, &diag)
		}
	}
	run(0, args...)
	run(2, append(args, "--no-skill", "--paseo-profile")...)
	run(2, "init", "--paseo-profile")
	if _, err := os.Stat(filepath.Join(home, "calls")); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("unexpected Paseo access: %v", err)
	}
	before := map[string]any{"id": "dev", "name": "Dev", "provider": "claude", "systemPrompt": "$(echo '한글'); *", "options": map[string]any{"value": true}}
	file := filepath.Join(home, "profiles")
	write := func(v any) []byte {
		t.Helper()
		data, err := json.Marshal(v)
		if err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(file, data, 0600); err != nil {
			t.Fatal(err)
		}
		return data
	}
	write([]any{before})
	args = append(args, "--paseo-profile")
	run(0, args...)
	data, err := os.ReadFile(file)
	if err != nil {
		t.Fatal(err)
	}
	var got []map[string]any
	if err = json.Unmarshal(data, &got); err != nil {
		t.Fatal(err)
	}
	if len(got) != 2 || !reflect.DeepEqual(got[0], before) {
		t.Fatalf("profiles = %v", got)
	}
	for k, v := range map[string]string{"id": "coordinator", "name": "Coordinator", "provider": "codex", "model": "gpt-6.3-astra", "modeId": "auto-review", "thinkingOptionId": "medium"} {
		if got[1][k] != v {
			t.Fatalf("%s = %v", k, got[1][k])
		}
	}
	for _, key := range []string{"systemPrompt", "notes"} {
		if s, _ := got[1][key].(string); s == "" {
			t.Errorf("missing %s", key)
		}
	}
	run(0, args...)
	for _, id := range []string{"custom-id", "coordinator"} {
		got[1]["id"] = id
		got[1]["name"] = "coordinator"
		if id == "coordinator" {
			got[1]["name"] = "Custom"
		}
		got[1]["systemPrompt"] = "local"
		want := write(got)
		run(0, append([]string{"wiki"}, args...)...)
		run(0, "update")
		if b, err := os.ReadFile(file); err != nil || !bytes.Equal(b, want) {
			t.Fatalf("user edit lost: %v", err)
		}
	}
	if b, err := os.ReadFile(filepath.Join(home, "writes")); err != nil || string(b) != "written\n" {
		t.Fatalf("unexpected profile overwrite: %q %v", b, err)
	}
}

func TestProfileRegistrationOutcomes(t *testing.T) {
	for _, tc := range []struct {
		mode, data string
		code       int
		write      bool
	}{
		{"", "", 0, true}, {"get", "", 1, false}, {"set", "", 1, false}, {"verify", "", 1, true},
		{"", "null", 1, false}, {"", "[{}]", 1, false}, {"", `[{"id":"dev","name":"Dev","provider":"codex","options":{"token":"[redacted]"}}]`, 1, false},
		{"absent", "", 0, false},
	} {
		t.Run(tc.mode+tc.data, func(t *testing.T) {
			home, args := profileFixture(t)
			t.Setenv("FAIL_AT", tc.mode)
			if tc.mode == "absent" {
				t.Setenv("PATH", t.TempDir())
			}
			if tc.data != "" {
				if err := os.WriteFile(filepath.Join(home, "profiles"), []byte(tc.data), 0600); err != nil {
					t.Fatal(err)
				}
			}
			var out, diag bytes.Buffer
			if code := Run(append(args, "--paseo-profile"), "dev", &out, &diag); code != tc.code {
				t.Fatalf("exit %d, expected %d: %s", code, tc.code, &diag)
			}
			if _, err := os.Stat(filepath.Join(home, "writes")); (tc.write && err != nil) || (!tc.write && !errors.Is(err, os.ErrNotExist)) {
				t.Fatalf("write state: %v", err)
			}
			if _, err := os.Stat(filepath.Join(home, ".agents/skills/verify/SKILL.md")); err != nil {
				t.Fatal(err)
			}
		})
	}
}

func TestProfileWizardConsent(t *testing.T) {
	for _, approve := range []bool{true, false} {
		p := &scriptedPrompt{path: t.TempDir(), agents: []string{"codex"}, answers: []bool{true}, profile: approve}
		plan, err := planWizard(context.Background(), p, filepath.Join(t.TempDir(), "config.json"))
		if err != nil || plan.Profile != approve {
			t.Fatalf("got %+v, %v", plan, err)
		}
	}
}

func TestProfileSkippedWhenInstallConflicts(t *testing.T) {
	home, args := profileFixture(t)
	dir := filepath.Join(home, ".agents", "skills", "project-coordinator")
	if err := os.MkdirAll(dir, 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "SKILL.md"), []byte("local"), 0600); err != nil {
		t.Fatal(err)
	}
	var out, diag bytes.Buffer
	if code := Run(append(args, "--paseo-profile"), "dev", &out, &diag); code != 1 {
		t.Fatalf("exit %d", code)
	}
	if _, err := os.Stat(filepath.Join(home, "calls")); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("unexpected profile access: %v", err)
	}
}

func TestWizardProfileRequiresSkillsAndFinalConsent(t *testing.T) {
	for _, tc := range []struct {
		agents  []string
		confirm bool
		want    error
	}{
		{nil, true, nil}, {[]string{"codex"}, false, ErrCancelled},
	} {
		p := &scriptedPrompt{path: t.TempDir(), agents: tc.agents, answers: []bool{tc.confirm}, profile: true}
		plan, err := planWizard(context.Background(), p, filepath.Join(t.TempDir(), "config.json"))
		if !errors.Is(err, tc.want) || plan.Profile {
			t.Fatalf("plan=%+v error=%v", plan, err)
		}
	}
}
