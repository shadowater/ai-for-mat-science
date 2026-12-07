"""Reproduce Fig. 1b from author source data with independent component-level config."""
import argparse
import copy
import json
import math
from pathlib import Path

from common import ROOT, load, plt
from matplotlib import font_manager

# 随课字体确保不同电脑的文字宽度一致；许可证见 assets/fonts。
for font in (ROOT / "assets/fonts").glob("NimbusSans-*.otf"):
    font_manager.fontManager.addfont(font)

VALID_LINESTYLES = {'-', '--', ':', '-.'}
VALID_TICK_DIRS = {'in', 'out', 'inout'}


def _check_finite(val, name, low=None, high=None):
    if type(val) not in (int, float) or not math.isfinite(val):
        raise ValueError(f'Invalid numeric value for {name}')
    if low is not None and val < low:
        raise ValueError(f'{name} must be >= {low}')
    if high is not None and val > high:
        raise ValueError(f'{name} must be <= {high}')
    return float(val)


def default_config():
    """Return the default component-level configuration for Fig. 1b."""
    source = load('glassy.json')
    return {
        'schema_version': 2,
        'source': 'data/glassy.json',
        'kind': 'publisher_source_data',
        'source_sha256': source['sha256'],
        'figure': {
            'width_in': 7.1,
            'height_in': 5.25,
            'dpi': 150,
            'facecolor': '#ffffff',
        },
        'axes': {
            'left': 0.140845,
            'bottom': 0.158095,
            'width': 0.701408,
            'height': 0.765714,
            'facecolor': '#ffffff',
        },
        'xlim': [0.0, 7.0],
        'ylim': [0.0, 80.0],
        'ticks': {
            'x': {
                'step': 1.0,
                'direction': 'in',
                'length_pt': 4.0,
                'width_pt': 1.0,
                'labelsize_pt': 17.0,
                'color': '#111111',
                'pad_pt': 4.0,
            },
            'y': {
                'step': 20.0,
                'direction': 'in',
                'length_pt': 4.0,
                'width_pt': 1.0,
                'labelsize_pt': 17.0,
                'color': '#111111',
                'pad_pt': 4.0,
            },
        },
        'labels': {
            'font_family': 'Nimbus Sans',
            'x': {
                'text': 'Strain',
                'unit': 'mm mm$^{-1}$',
                'show_unit': True,
                'fontsize_pt': 17.0,
                'color': '#111111',
                'pad_pt': 6.0,
            },
            'y': {
                'text': 'Stress',
                'unit': 'MPa',
                'show_unit': True,
                'fontsize_pt': 17.0,
                'color': '#111111',
                'pad_pt': 26.0,
            },
        },
        'curves': [
            {
                'concentration_M': 5.0,
                'label': 'PAA-PP-5.0 M',
                'color': '#009E73',
                'linewidth': 1.4,
                'linestyle': '-',
                'visible': True,
            },
            {
                'concentration_M': 5.5,
                'label': 'PAA-PP-5.5 M',
                'color': '#0072B2',
                'linewidth': 1.4,
                'linestyle': '-',
                'visible': True,
            },
            {
                'concentration_M': 6.0,
                'label': 'PAA-PP-6.0 M',
                'color': '#56B4E9',
                'linewidth': 1.4,
                'linestyle': '-',
                'visible': True,
            },
            {
                'concentration_M': 6.5,
                'label': 'PAA-PP-6.5 M',
                'color': '#D55E00',
                'linewidth': 1.4,
                'linestyle': '-',
                'visible': True,
            },
        ],
        'legend': {
            'show': True,
            'x': 1.175,
            'y': 0.97,
            'fontsize_pt': 17.0,
            'frameon': False,
            'handlelength': 1.1,
            'handletextpad': 0.35,
            'borderaxespad': 0.0,
            'labelspacing': 0.05,
        },
        'inset': {
            'show': True,
            'bounds': [0.2289, 0.5398, 0.502, 0.5],
            'xlim': [0.0, 0.3],
            'ylim': [0.0, 80.0],
            'linewidth': 1.4,
            'xticks': [0.0, 0.1, 0.2, 0.3],
            'yticks': [0.0, 20.0, 40.0, 60.0, 80.0],
            'tick_labelsize_pt': 17.0,
            'show_labels': True,
            'xlabel': 'Strain (mm mm$^{-1}$)',
            'ylabel': 'Stress (MPa)',
            'label_fontsize_pt': 17.0,
        },
        'spines': {
            'top': False,
            'right': False,
            'left': True,
            'bottom': True,
            'linewidth': 1.0,
            'color': '#111111',
        },
        'panel_label': {
            'show': True,
            'text': 'b',
            'x': -0.20,
            'y': 0.98,
            'fontsize_pt': 23.0,
            'weight': 'bold',
            'color': '#111111',
        },
    }


def _validate_config(cfg):
    if not isinstance(cfg, dict):
        raise ValueError('Config must be a JSON object')
    source = load('glassy.json')
    if cfg.get('schema_version') != 2:
        raise ValueError('Expected schema_version == 2')
    if cfg.get('source') != 'data/glassy.json' or cfg.get('kind') != 'publisher_source_data':
        raise ValueError('Config source metadata mismatch')
    if cfg.get('source_sha256') != source['sha256']:
        raise ValueError('source_sha256 does not match data/glassy.json')

    out = copy.deepcopy(default_config())
    for section in ('figure', 'axes', 'legend', 'inset', 'spines', 'panel_label'):
        if isinstance(cfg.get(section), dict):
            out[section].update(cfg[section])

    if isinstance(cfg.get('ticks'), dict):
        for axis in ('x', 'y'):
            if isinstance(cfg['ticks'].get(axis), dict):
                out['ticks'][axis].update(cfg['ticks'][axis])

    if isinstance(cfg.get('labels'), dict):
        if 'font_family' in cfg['labels']:
            out['labels']['font_family'] = cfg['labels']['font_family']
        for axis in ('x', 'y'):
            if isinstance(cfg['labels'].get(axis), dict):
                out['labels'][axis].update(cfg['labels'][axis])

    for key in ('xlim', 'ylim'):
        if key in cfg:
            if not isinstance(cfg[key], list) or len(cfg[key]) != 2:
                raise ValueError(f'{key} must be [min, max]')
            out[key] = [_check_finite(cfg[key][0], f'{key}[0]'), _check_finite(cfg[key][1], f'{key}[1]')]
            if out[key][1] <= out[key][0]:
                raise ValueError(f'{key}[1] must be > {key}[0]')

    _check_finite(out['figure']['width_in'], 'figure.width_in', 2.0, 20.0)
    _check_finite(out['figure']['height_in'], 'figure.height_in', 2.0, 20.0)
    _check_finite(out['figure']['dpi'], 'figure.dpi', 72, 600)

    _check_finite(out['axes']['left'], 'axes.left', 0.02, 0.5)
    _check_finite(out['axes']['bottom'], 'axes.bottom', 0.02, 0.5)
    _check_finite(out['axes']['width'], 'axes.width', 0.2, 0.95)
    _check_finite(out['axes']['height'], 'axes.height', 0.2, 0.95)

    for axis in ('x', 'y'):
        tk = out['ticks'][axis]
        _check_finite(tk['step'], f'ticks.{axis}.step', 0.1, 100.0)
        _check_finite(tk['length_pt'], f'ticks.{axis}.length_pt', 0.0, 14.0)
        _check_finite(tk['width_pt'], f'ticks.{axis}.width_pt', 0.2, 5.0)
        _check_finite(tk['labelsize_pt'], f'ticks.{axis}.labelsize_pt', 5.0, 24.0)
        _check_finite(tk['pad_pt'], f'ticks.{axis}.pad_pt', 0.0, 20.0)
        if tk['direction'] not in VALID_TICK_DIRS:
            raise ValueError(f'Invalid ticks.{axis}.direction')

        lb = out['labels'][axis]
        _check_finite(lb['fontsize_pt'], f'labels.{axis}.fontsize_pt', 6.0, 28.0)
        _check_finite(lb['pad_pt'], f'labels.{axis}.pad_pt', 0.0, 30.0)
        if type(lb['show_unit']) is not bool:
            raise ValueError(f'labels.{axis}.show_unit must be bool')

    if 'curves' in cfg:
        if not isinstance(cfg['curves'], list) or len(cfg['curves']) != 4:
            raise ValueError('curves must have 4 entries')
        for i, item in enumerate(cfg['curves']):
            if not isinstance(item, dict):
                raise ValueError(f'curves[{i}] must be dict')
            merged = dict(out['curves'][i])
            merged.update(item)
            _check_finite(merged['linewidth'], f'curves[{i}].linewidth', 0.2, 10.0)
            if merged['linestyle'] not in VALID_LINESTYLES:
                raise ValueError(f'Invalid linestyle at curves[{i}]')
            if type(merged['visible']) is not bool:
                raise ValueError(f'curves[{i}].visible must be bool')
            if not isinstance(merged['color'], str) or not merged['color']:
                raise ValueError(f'Invalid color at curves[{i}]')
            out['curves'][i] = merged

    for key in ('handlelength', 'handletextpad', 'borderaxespad', 'labelspacing'):
        _check_finite(out['legend'][key], f'legend.{key}', 0.0, 5.0)

    _check_finite(out['legend']['x'], 'legend.x', 0.0, 1.2)
    _check_finite(out['legend']['y'], 'legend.y', 0.0, 1.2)
    _check_finite(out['legend']['fontsize_pt'], 'legend.fontsize_pt', 6.0, 24.0)
    if type(out['legend']['show']) is not bool or type(out['legend']['frameon']) is not bool:
        raise ValueError('legend.show and legend.frameon must be bool')

    if not isinstance(out['inset']['bounds'], list) or len(out['inset']['bounds']) != 4:
        raise ValueError('inset.bounds must be 4 numbers')
    for idx, b in enumerate(out['inset']['bounds']):
        _check_finite(b, f'inset.bounds[{idx}]', 0.0, 1.0)
    for key in ('xticks', 'yticks'):
        values = out['inset'][key]
        if not isinstance(values, list) or not 1 <= len(values) <= 30:
            raise ValueError(f'inset.{key} must contain 1–30 numbers')
        for value in values:
            _check_finite(value, f'inset.{key}')

    _check_finite(out['inset']['linewidth'], 'inset.linewidth', 0.2, 8.0)
    _check_finite(out['inset']['tick_labelsize_pt'], 'inset.tick_labelsize_pt', 5.0, 20.0)
    _check_finite(out['inset']['label_fontsize_pt'], 'inset.label_fontsize_pt', 5.0, 20.0)
    if type(out['inset']['show']) is not bool or type(out['inset']['show_labels']) is not bool:
        raise ValueError('inset booleans must be bool')

    _check_finite(out['spines']['linewidth'], 'spines.linewidth', 0.2, 5.0)
    for side in ('top', 'right', 'left', 'bottom'):
        if type(out['spines'][side]) is not bool:
            raise ValueError(f'spines.{side} must be bool')

    _check_finite(out['panel_label']['x'], 'panel_label.x', -0.5, 1.2)
    _check_finite(out['panel_label']['y'], 'panel_label.y', -0.2, 1.3)
    _check_finite(out['panel_label']['fontsize_pt'], 'panel_label.fontsize_pt', 6.0, 30.0)
    if type(out['panel_label']['show']) is not bool:
        raise ValueError('panel_label.show must be bool')

    return out


def load_config(path):
    """Load and validate a JSON configuration file."""
    raw = json.loads(Path(path).read_text(encoding='utf8'))
    return _validate_config(raw)


def _frange(start, stop, step):
    vals = []
    cur = start
    while cur <= stop + 1e-9:
        vals.append(round(cur, 6))
        cur += step
    return vals


def render(config=None):
    """Render Fig. 1b using author source data and return the Matplotlib Figure."""
    cfg = default_config() if config is None else _validate_config(config)
    source = load('glassy.json')

    plt.rcParams.update({'font.family': cfg['labels']['font_family'],
                         'mathtext.fontset': 'custom',
                         'mathtext.rm': cfg['labels']['font_family'],
                         'mathtext.cal': cfg['labels']['font_family'],
                         'mathtext.it': cfg['labels']['font_family'] + ':italic',
                         'svg.fonttype': 'path'})

    fig_cfg = cfg['figure']
    fig = plt.figure(
        figsize=(fig_cfg['width_in'], fig_cfg['height_in']),
        dpi=fig_cfg['dpi'],
        facecolor=fig_cfg['facecolor'],
    )
    ax_cfg = cfg['axes']
    ax = fig.add_axes(
        [ax_cfg['left'], ax_cfg['bottom'], ax_cfg['width'], ax_cfg['height']],
        facecolor=ax_cfg['facecolor'],
    )

    visible_handles = []
    for curve_data, c_cfg in zip(source['curves'], cfg['curves']):
        x = [p['strain'] for p in curve_data['points']]
        y = [p['stress_MPa'] for p in curve_data['points']]
        line, = ax.plot(
            x,
            y,
            color=c_cfg['color'],
            linewidth=c_cfg['linewidth'],
            linestyle=c_cfg['linestyle'],
            label=c_cfg['label'],
            visible=c_cfg['visible'],
        )
        if c_cfg['visible']:
            visible_handles.append(line)

    ax.set_xlim(cfg['xlim'][0], cfg['xlim'][1])
    ax.set_ylim(cfg['ylim'][0], cfg['ylim'][1])

    tkx = cfg['ticks']['x']
    tky = cfg['ticks']['y']
    ax.set_xticks(_frange(cfg['xlim'][0], cfg['xlim'][1], tkx['step']))
    ax.set_yticks(_frange(cfg['ylim'][0], cfg['ylim'][1], tky['step']))
    ax.tick_params(
        axis='x',
        direction=tkx['direction'],
        length=tkx['length_pt'],
        width=tkx['width_pt'],
        labelsize=tkx['labelsize_pt'],
        colors=tkx['color'],
        pad=tkx['pad_pt'],
        top=cfg['spines']['top'],
    )
    ax.tick_params(
        axis='y',
        direction=tky['direction'],
        length=tky['length_pt'],
        width=tky['width_pt'],
        labelsize=tky['labelsize_pt'],
        colors=tky['color'],
        pad=tky['pad_pt'],
        right=cfg['spines']['right'],
    )

    lx = cfg['labels']['x']
    ly = cfg['labels']['y']
    xlabel = f"{lx['text']} ({lx['unit']})" if lx['show_unit'] and lx['unit'] else lx['text']
    ylabel = f"{ly['text']} ({ly['unit']})" if ly['show_unit'] and ly['unit'] else ly['text']
    ax.set_xlabel(xlabel, fontsize=lx['fontsize_pt'], color=lx['color'], labelpad=lx['pad_pt'])
    ax.set_ylabel(ylabel, fontsize=ly['fontsize_pt'], color=ly['color'], labelpad=ly['pad_pt'])

    sp = cfg['spines']
    for side in ('top', 'right', 'left', 'bottom'):
        ax.spines[side].set_visible(sp[side])
        ax.spines[side].set_linewidth(sp['linewidth'])
        ax.spines[side].set_color(sp['color'])

    leg = cfg['legend']
    if leg['show'] and visible_handles:
        ax.legend(
            handles=visible_handles,
            loc='upper right',
            bbox_to_anchor=(leg['x'], leg['y']),
            fontsize=leg['fontsize_pt'],
            frameon=leg['frameon'],
            handlelength=leg['handlelength'],
            handletextpad=leg['handletextpad'],
            borderaxespad=leg['borderaxespad'],
            labelspacing=leg['labelspacing'],
        )

    ins = cfg['inset']
    if ins['show']:
        inset_ax = ax.inset_axes(ins['bounds'])
        inset_ax.set_facecolor(ax_cfg['facecolor'])
        for curve_data, c_cfg in zip(source['curves'], cfg['curves']):
            if not c_cfg['visible']:
                continue
            x = [p['strain'] for p in curve_data['points']]
            y = [p['stress_MPa'] for p in curve_data['points']]
            inset_ax.plot(
                x,
                y,
                color=c_cfg['color'],
                linewidth=ins['linewidth'],
                linestyle=c_cfg['linestyle'],
            )
        inset_ax.set_xlim(ins['xlim'][0], ins['xlim'][1])
        inset_ax.set_ylim(ins['ylim'][0], ins['ylim'][1])
        inset_ax.set_xticks(ins['xticks'])
        inset_ax.set_yticks(ins['yticks'])
        from matplotlib.ticker import StrMethodFormatter
        inset_ax.xaxis.set_major_formatter(StrMethodFormatter('{x:g}'))
        inset_ax.tick_params(
            axis='x',
            direction=tkx['direction'],
            length=max(2.0, tkx['length_pt'] * 0.75),
            width=max(0.5, tkx['width_pt'] * 0.8),
            labelsize=ins['tick_labelsize_pt'],
            colors=tkx['color'],
        )
        inset_ax.tick_params(
            axis='y',
            direction=tky['direction'],
            length=max(2.0, tky['length_pt'] * 0.75),
            width=max(0.5, tky['width_pt'] * 0.8),
            labelsize=ins['tick_labelsize_pt'],
            colors=tky['color'],
        )
        for side in ('top', 'right', 'left', 'bottom'):
            inset_ax.spines[side].set_visible(sp[side])
            inset_ax.spines[side].set_linewidth(max(0.6, sp['linewidth'] * 0.8))
            inset_ax.spines[side].set_color(sp['color'])
        if ins['show_labels']:
            inset_ax.set_xlabel(ins['xlabel'], fontsize=ins['label_fontsize_pt'], color=lx['color'])
            inset_ax.set_ylabel(ins['ylabel'], fontsize=ins['label_fontsize_pt'], color=ly['color'])

    pl = cfg['panel_label']
    if pl['show'] and pl['text']:
        ax.text(
            pl['x'],
            pl['y'],
            pl['text'],
            transform=ax.transAxes,
            fontsize=pl['fontsize_pt'],
            fontweight=pl['weight'],
            color=pl['color'],
            va='bottom',
            ha='left',
        )

    return fig


def _clean_svg(path):
    if path.suffix.lower() == '.svg':
        lines = [line.rstrip() for line in path.read_text(encoding='utf8').splitlines()]
        path.write_text('\n'.join(lines) + '\n', encoding='utf8')


def main():
    parser = argparse.ArgumentParser(description='Render Fig. 1b from config JSON')
    parser.add_argument('--settings', type=Path, help='Path to plot-request.json')
    parser.add_argument('--out', type=Path, default=ROOT / 'outputs/custom', help='Output file or stem (writes .svg and .png)')
    args = parser.parse_args()
    cfg = load_config(args.settings) if args.settings else default_config()
    fig = render(cfg)
    if args.out.suffix.lower() in ('.svg', '.png', '.pdf'):
        args.out.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(args.out)
        _clean_svg(args.out)
        print(f'Saved {args.out}')
    else:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        for ext in ('.svg', '.png'):
            target = args.out.with_suffix(ext)
            fig.savefig(target)
            _clean_svg(target)
            print(f'Saved {target}')
    plt.close(fig)


if __name__ == '__main__':
    main()
