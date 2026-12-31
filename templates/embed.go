// Package templates embeds default templates. Installed user templates are never updated.
package templates

import "embed"

//go:embed *.md coordinator-profile.json
var Files embed.FS
