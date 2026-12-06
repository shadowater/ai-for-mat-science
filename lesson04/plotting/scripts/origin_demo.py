"""Optional: run with Windows Python + licensed Origin + originpro. Not validated locally."""
from pathlib import Path
import json

def main():
    import originpro as op
    root=Path(__file__).resolve().parents[1]
    out=root/'outputs/origin';out.mkdir(parents=True,exist_ok=True)
    project=out/'stress-strain.opju'
    if project.exists():raise FileExistsError('Choose a new output directory before rerunning')
    curve=json.loads((root/'data/glassy.json').read_text(encoding='utf8'))['curves'][0]
    # Create a new worksheet/graph in the connected session; never clear a user's project.
    wks=op.new_sheet('w',lname='Lesson04 source data')
    wks.from_list(0,[p['strain'] for p in curve['points']],lname='Strain',units='mm/mm')
    wks.from_list(1,[p['stress_MPa'] for p in curve['points']],lname='Stress',units='MPa')
    graph=op.new_graph(template='line');layer=graph[0]
    layer.add_plot(wks,coly=1,colx=0,type='l');layer.rescale()
    graph.save_fig(str(out/'stress-strain.png'),width=1800)
    op.save(str(project))
    print(project)

if __name__=='__main__':main()
