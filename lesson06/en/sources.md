# Sources and revision notes

[Lesson index](README.md) · [中文](../来源说明.md)

The new lecture text, Python examples and classroom calculations are prepared for this course. Reference facts and conventions are linked below. Inherited ice-study figures have been moved unchanged into `references/ice/`; their separate provenance is documented below. The earlier draft directories have been incorporated and removed.

| Source | Use in the course |
| --- | --- |
| [NASA Mercury fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html) | Rounded orbital elements and observed sidereal period; not an epoch-specific ephemeris |
| [JPL astrodynamic parameters](https://ssd.jpl.nasa.gov/astro_par.html) | Solar gravitational parameter and SI conventions |
| [Markley, Kepler Equation Solver, NASA (1995)](https://ntrs.nasa.gov/citations/19950023107) | Distinguish orbit parameterization from time stepping; our simple Newton iteration is not a reproduction of Markley's algorithm |
| [Chenciner & Montgomery (2000), Annals of Mathematics](https://annals.math.princeton.edu/articles/12364) · [published numerical initial conditions](https://people.ucsc.edu/~rmont/Nbdy/NbdyB.html) | Equal-mass figure-eight three-body example; numerical trajectory, not a general elementary closed-form solution |
| [Oregon State University: Mercury](https://sites.science.oregonstate.edu/coursewikis/GGR/_export/xhtml/book/content/mercury.html) | Relativistic residual perihelion advance |
| [OpenMM 8.6: standard forces](https://docs.openmm.org/latest/userguide/theory/02_standard_forces.html) | Potential expression conventions; molecular interactions are not all metallic models |
| [OpenMM: other features](https://docs.openmm.org/latest/userguide/theory/05_other_features.html) | Periodic boxes and local minimization |
| [GROMACS 2024.6: molecular dynamics](https://manual.gromacs.org/2024.6/reference-manual/algorithms/molecular-dynamics.html) | Verlet, coupling parameters, pressure and ensemble distinctions |
| [Bussi, Donadio & Parrinello (2007)](https://doi.org/10.1063/1.2408420) | Canonical stochastic velocity rescaling, distinct from deterministic rescaling |
| [LAMMPS: EAM](https://docs.lammps.org/pair_eam.html) | Pair and embedding contributions in a metallic many-body model |

The orbit uses metres, seconds and kilograms internally. Browser displays may use scaled distances and days, with explicit labels. An eccentricity of 0.205630 and a semimajor axis of 5.790905e10 m define the classroom initial state. The reference is obtained by solving Kepler's equation. Energy errors and return periods are computed from numerical trajectories, not drawn by hand. The Python verification report is [physics.json](../verification/physics.json).

The reader reuses the fourth lesson's layout approach. Local third-party rendering libraries retain their licences and notices under `reader/vendor/`. Scientific corrections are recorded in the [independent review](../verification/science_review.md). Review does not establish that every possible parameter choice is physically or numerically reliable: compare step sizes and respect the stated model scope.

The solar parameter 1.32712440018e20 m³/s² is a fixed classroom approximation. The current JPL DE440 value is 1.32712440041279419e20 m³/s²; the relative difference is about 1.8e-10 and does not affect the displayed precision. The classroom constant is kept fixed for reproducibility.

## MD calculations and inherited ice figures

The two cases under `data/demixing/` were actually calculated using `scripts/mixture.py`. Each case records version, units, seed, model, CPU thread count and file hashes in `metadata.json`. `scripts/analyze_mixture.py` computes RDF using finite-N global-density normalization. See [OpenMM integration](https://docs.openmm.org/latest/userguide/theory/04_integrators.html), [NGLView](https://github.com/nglviewer/nglview) and [GROMACS RDF conventions](https://manual.gromacs.org/2019-current/reference-manual/analysis/radial-distribution-function.html). The generic LJ model is not parameterized for a named experimental material.

The ice figures are attributed in the inherited drafts to 陈昌鸿, 《基于分子动力学的小分子氨基酸抗冻机理研究》, Tianjin University, May 2023. They were already extracted into the supplied course folders; the original full thesis/Word and raw trajectories are not present. The [asset manifest](../references/ice/provenance.json) records filenames, previous locations and SHA256 hashes. The images are copied byte-for-byte, not redrawn or digitized. No redistribution license was supplied; original rights remain with the author and these figures are not relicensed as course-created work. Recheck permissions before distributing them beyond the existing teaching context.

Chapter-3 and chapter-4 figures belong to different systems. Unverified detailed method settings from older prose are not promoted into established facts. The workbench is an original-figure reader, not a reproduction of ice-growth simulations. No numerical trajectory is inferred from figure pixels.

The seven QQ groups in chapter 6.11 were supplied by the instructor, along with their topic descriptions. The recommendation is not independent verification of group ownership or current admission. The instructor also recommends 计算化学公社; software and community links are centralized in `data/md_resources.json`.

## Property analysis and learning resources

Chapter 6.13 is an introductory guide, not a new set of measured properties. Its references include [MDAnalysis analysis modules](https://docs.mdanalysis.org/stable/documentation_pages/analysis_modules.html), [MSD](https://docs.mdanalysis.org/stable/documentation_pages/analysis/msd.html), [NoJump assumptions](https://docs.mdanalysis.org/stable/documentation_pages/transformations/nojump.html), [unit conventions](https://docs.mdanalysis.org/stable/documentation_pages/units.html), and the [freud documentation](https://freud.readthedocs.io/en/latest/). Individual method pages are linked in the chapter and `data/property_analysis_resources.json`. The tools' latest documentation can change independently; use documentation matching an installed version. No new diffusion coefficient, hydrogen-bond trajectory or experimental scattering pattern is claimed for the bundled LJ data.

The four Bilibili channel names and URLs in chapter 6.14 and `data/learning_channels.json` were supplied by the instructor, categorized as mathematics/science communication. Tracking query parameters were removed without changing the account IDs or destination paths. The pages did not expose complete video content during access checks; no specific video content, current account ownership or transcript was independently verified. Only links are provided, with no copied or redistributed video assets. These are personal recommendations, not compulsory viewing or replacements for original scientific sources.
