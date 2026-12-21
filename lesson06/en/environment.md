# Optional MD and notebook environment

[Lesson index](README.md) · [中文](../环境配置.md)

### Read first, install only when needed

The webpage runs with Python's standard library and reads local data. OpenMM, MDTraj and NGLView are only needed to rerun simulations or execute the notebook. A Python **environment** is an isolated collection of Python and packages; a Jupyter **kernel** is the process that executes notebook code. Select the kernel belonging to the environment you installed. Installation is supplied for self-study, not a live lecture requirement.

### Create one consistent environment

From the repository root, in a terminal where conda is available:

```bash
conda create -n lesson06-md python=3.12 pip -y
conda activate lesson06-md
python -m pip install -r lesson06/requirements-md.txt
python -m ipykernel install --user --name lesson06-md --display-name "Python 3 (lesson06-md)"
python -m jupyterlab lesson06/6.9_lj_demixing.ipynb
```

Most dependency ranges allow compatible updates; NGLView is pinned for a matching Python/JavaScript widget, with `setuptools<81` because this release uses `pkg_resources`. The bundled calculations were made with Python 3.14.4, OpenMM 8.6.1 and NumPy 2.5.5; notebook verification uses MDTraj 1.11.2, NGLView 3.1.4 and JupyterLab 4.7.0. Python 3.12 above is a separate suggested environment, not a claim that all those exact versions were tested there. CPU execution is sufficient; no CUDA installation is required for this example. Initial package installation requires network access, while local data and the installed widget can then be used offline.

In WSL, keep the environment and paths consistently in Linux, or run the entire notebook in a Windows Python environment. Do not mix a Windows executable with inaccessible Linux absolute paths. Start Jupyter from a terminal in the intended environment, and open its printed local browser link. Do not share a Jupyter access token publicly.

### Check the packages and widget

```bash
python -c "import openmm, mdtraj, nglview; print(openmm.__version__, mdtraj.__version__, nglview.__version__)"
python lesson06/scripts/verify_mixture.py
```

Run the notebook from top to bottom. The NGLView cell should show a three-dimensional box, coloured particles and a frame control. If it only prints widget text, confirm that the selected kernel has NGLView installed, that the Jupyter frontend has the corresponding widget extension, and restart Jupyter after installation. A static HTML or repository notebook preview does not execute widgets. See [NGLView installation](https://github.com/nglviewer/nglview) and [OpenMM installation](https://docs.openmm.org/latest/userguide/application/01_getting_started.html).

The notebook defaults to bundled data. To rerun, enable its explicit run switch or follow chapter 6.9. `lesson06/outputs/`, `lesson06/.venv/` and notebook checkpoint directories are ignored by Git; the compact classroom dataset remains part of the course.

The NGLView pin avoids the Python/frontend version mismatch reproduced with 4.0.1; see the [upstream issue](https://github.com/nglviewer/nglview/issues/1172). After changing versions, restart the Jupyter server and kernel and reload the browser. Do not rely on a successful Python import as proof that the browser widget renders.

For maintainers, `tests/verify_notebook_browser.cjs` can check the live widget in a running JupyterLab session with Playwright. Set `LESSON06_JUPYTER_URL` to the notebook URL; `LESSON06_PLAYWRIGHT` and `LESSON06_BROWSER` select the installed browser tooling. It runs the notebook, checks the canvas, moves the frame control to 100 and checks that the image changes. This is optional and is not needed to study the lesson.
