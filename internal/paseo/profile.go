// Package paseo registers an optional local launch profile through the Paseo CLI.
package paseo

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os/exec"
	"reflect"
	"strings"
	"time"

	"github.com/twotwobread/nika-skills/templates"
)

const key = "daemon.agentProfiles"

type profile map[string]any

var (
	ErrInvalid      = errors.New("invalid Paseo profile response")
	ErrRedacted     = errors.New("Paseo masked existing settings; cannot safely replace the profile list")
	ErrVerification = errors.New("Paseo profile read-back differed from the requested list")
)

func config(ctx context.Context, args ...string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, 15*time.Second)
	defer cancel()
	data, err := exec.CommandContext(ctx, "paseo", append([]string{"daemon", "config"}, args...)...).Output()
	if ctx.Err() != nil {
		return nil, ctx.Err()
	}
	if err != nil {
		return nil, fmt.Errorf("paseo daemon config %s: %w", args[0], err)
	}
	return data, nil
}

func read(ctx context.Context) ([]profile, error) {
	data, err := config(ctx, "get", key)
	if err != nil {
		return nil, err
	}
	var res struct {
		Path  string
		Set   *bool
		Value []profile
	}
	dec := json.NewDecoder(bytes.NewReader(data))
	dec.UseNumber()
	if !json.Valid(data) || dec.Decode(&res) != nil || res.Path != key || res.Set == nil || *res.Set != (res.Value != nil) {
		return nil, ErrInvalid
	}
	for _, p := range res.Value {
		for _, field := range []string{"id", "name", "provider"} {
			if value, _ := p[field].(string); strings.TrimSpace(value) == "" {
				return nil, ErrInvalid
			}
		}
	}
	return res.Value, nil
}

func inspect(ctx context.Context) ([]profile, bool, error) {
	profiles, err := read(ctx)
	if err != nil {
		return nil, false, err
	}
	for _, p := range profiles {
		for _, field := range []string{"id", "name"} {
			if strings.EqualFold(strings.TrimSpace(p[field].(string)), "coordinator") {
				return profiles, true, nil
			}
		}
	}
	// get replaces sensitive values with a marker. Never pass those placeholders
	// to set, which replaces the entire array.
	data, err := json.Marshal(profiles)
	if err != nil {
		return nil, false, err
	}
	if bytes.Contains(data, []byte("[redacted]")) {
		return nil, false, ErrRedacted
	}
	return profiles, false, nil
}

// Exists checks the local profile list without modifying it.
func Exists(ctx context.Context) (bool, error) {
	_, exists, err := inspect(ctx)
	return exists, err
}

// Register reads again after interactive consent. It never updates an existing
// profile. A failed verification is reported without attempting a second write.
func Register(ctx context.Context) (created bool, err error) {
	profiles, exists, err := inspect(ctx)
	if err != nil || exists {
		return false, err
	}
	raw, err := templates.Files.ReadFile("coordinator-profile.json")
	if err != nil {
		return false, err
	}
	var coordinator profile
	if err = json.Unmarshal(raw, &coordinator); err != nil {
		return false, err
	}
	want := append(profiles, coordinator)
	value, err := json.Marshal(want)
	if err != nil {
		return false, err
	}
	if _, err = config(ctx, "set", key, string(value)); err != nil {
		return false, err
	}
	got, err := read(ctx)
	if err != nil {
		return false, fmt.Errorf("read back Paseo profiles: %w", err)
	}
	if !reflect.DeepEqual(want, got) {
		return false, ErrVerification
	}
	return true, nil
}
