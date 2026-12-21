# Lesson 6: Build our physical models

[中文](../README.md) · [Focused reader](../reader/index.html) · [Workbenches](../demos/index.html)

Follow the updated outline from orbital motion to molecular dynamics, then run and analyze a real two-type LJ comparison and read an ice-growth case. The fourteen chapters use a subsection-focused reader and separate workbenches: explanations, equations, tables and code from one subsection stay together, with vertical scrolling for longer content.

| Outline | Chapter | Observe or change |
| --- | --- | --- |
| 1.1 | [6.1 Mercury around the Sun](6.1_mercury_model.md) | Initial velocity and assumptions |
| 1.2 | [6.2 Explicit Euler](6.2_euler.md) | Step size, reference orbit and errors |
| 1.3 | [6.3 Velocity Verlet](6.3_verlet.md) | Approximate conservation and convergence |
| 1.4 | [6.4 Two bodies and the barycentre](6.4_two_body.md) | Mass ratio, barycentre and a three-body extension |
| 2.1 | [6.5 Potential, forces and force fields](6.5_force_field.md) | LJ, Coulomb, bonds, angles and torsions |
| 2.2 | [6.6 Boundaries and ensembles](6.6_ensembles.md) | Periodicity, thermostats, barostats and fluctuations |
| 2.3 | [6.7 Model building and minimization](6.7_minimization.md) | Identity, positions, parameters, clashes and local minima |
| 2.4 | [6.8 Running MD](6.8_running_md.md) | Step size, duration, output and storage |
| 2.5 | [6.9 LJ segregation](6.9_lj_demixing.md) | Actual OpenMM trajectories and NGLView |
| 2.6 | [6.10 RDF and time-series analysis](6.10_rdf_analysis.md) | Pair normalization, temperature and energy |
| 2.7 | [6.11 Software, force fields and communities](6.11_md_resources.md) | Official resources, 计算化学公社 and seven QQ groups |
| 2.8 | [6.12 Small molecules and ice growth](6.12_ice_growth.md) | Original figures, interface speed and evidence limits |
| Property overview | [6.13 Common properties](6.13_properties.md) | RDF, MSD, structural/dynamical observables; MDAnalysis / freud |
| Closing discussion | [6.14 Learning with an Agent](6.14_learning_with_agents.md) | Example, abbreviations, core ideas and assisted reproduction |

## Open locally

From the repository root:

```bash
python3 lesson06/scripts/serve.py
```

Open <http://localhost:8006/reader/> in a browser, including a Windows browser when the server runs in WSL. Keep the terminal running; Ctrl+C stops the service. Use `--port 8016` if the default port is occupied. The course webpage and bundled trajectories require no API key or simulation installation. Opening through HTTP is recommended; external resource links still require the internet.

After editing the Markdown, run `python3 lesson06/reader/build_content.py` to rebuild the offline text bundle. To rerun MD or use the NGLView notebook, follow the [environment guide](environment.md) and open [6.9_lj_demixing.ipynb](../6.9_lj_demixing.ipynb). It reads actual bundled data by default. Simulation outputs go to an ignored directory; installing the optional packages is a self-study step, not a required live classroom demonstration.

## What the examples establish

The orbit and minimization examples explain numerical models. The LJ comparison contains two actual 216-particle OpenMM runs, each 50 ps long, and derived RDF/time-series data. The ice example displays inherited original figures; the thesis text and raw trajectory are unavailable here, so no ice trajectory is invented. The useful content and figures from the earlier draft directories have been incorporated into the numbered chapters and `references/ice/`; the old directories are removed.

Read the [source notes](sources.md) and [independent review](../verification/science_review.md). Verification scripts are `scripts/verify_physics.py`, `scripts/verify_content.py` and, in the optional environment, `scripts/verify_mixture.py`. Browser checks are described in [reader/README.md](../reader/README.md). Software and data checks do not replace validation of a scientific model.
