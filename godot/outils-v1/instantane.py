"""Installer sur la branche un export Web déjà construit, sans lancer de compilation."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[2]
FILES = ('index.html', 'index.js', 'index.wasm', 'index.pck', 'index.png',
         'index.audio.worklet.js', 'index.audio.position.worklet.js')


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def install(channel, revision):
    commit = git('rev-parse', '--verify', revision + '^{commit}').decode().strip()
    promotion = channel == 'publique'
    source = 'essais/preproduction' if promotion else 'essais/godot-v1'
    destination = ROOT / 'essais' / ('stable-v1' if promotion else 'preproduction')
    # Tous les fichiers sont présents et contrôlés avant de toucher à la destination.
    with TemporaryDirectory(dir=destination.parent) as folder:
        stage = Path(folder)
        hashes = {}
        for name in FILES:
            data = git('show', f'{commit}:{source}/{name}')
            (stage / name).write_bytes(data)
            hashes[name] = sha256(data).hexdigest()
        if promotion:
            previous = json.loads(git('show', f'{commit}:{source}/version.json'))
            if previous['sha256'] != hashes:
                raise ValueError('Le contenu diffère du manifeste de préproduction.')
            export = previous['export']
        else:
            export = commit
        html = (stage / 'index.html').read_text()
        pattern = r'const GODOT_CONFIG = (\{.*?\});'
        match = re.search(pattern, html)
        config = json.loads(match[1])
        if not promotion and config['args']:
            raise ValueError('Arguments de lancement inattendus.')
        if promotion and config['args'] != ['--', '--preproduction']:
            raise ValueError('Entrée de préproduction inattendue.')
        config['args'] = [] if promotion else ['--', '--preproduction']
        html = html[:match.start(1)] + json.dumps(config, separators=(',', ':')) + html[match.end(1):]
        (stage / 'index.html').write_text(html)
        hashes['index.html'] = sha256(html.encode()).hexdigest()
        manifest = {'canal': channel, 'export': export, 'origine': commit, 'sha256': hashes}
        (stage / 'version.json').write_text(json.dumps(manifest, indent=2) + '\n')
        destination.mkdir(exist_ok=True)
        for name in (*FILES, 'version.json'):
            (stage / name).replace(destination / name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('canal', choices=['preproduction', 'publique'])
    parser.add_argument('revision', help='Commit contenant les fichiers exportés et vérifiés')
    args = parser.parse_args()
    install(args.canal, args.revision)
