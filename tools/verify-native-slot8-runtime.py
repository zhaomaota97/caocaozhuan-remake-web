from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]
DEFAULT_CAPTURE=ROOT/'analysis/live-startup-20261104-101137'
DEFAULT_END_TURN_CAPTURE=ROOT/'analysis/live-startup-20261104-103806'
ALTERNATE_END_TURN_CAPTURE=ROOT/'analysis/live-startup-20261104-144823'
THIRD_END_TURN_CAPTURE=ROOT/'analysis/live-startup-20261105-035814'
FOURTH_END_TURN_CAPTURE=ROOT/'analysis/live-startup-20261105-063119'
SIXTH_END_TURN_CAPTURE=ROOT/'analysis/live-startup-20261106-084416'
SIXTH_FOLLOWUP_CAPTURE=ROOT/'analysis/live-startup-20261106-085703'
FOURTH_FOLLOWUP_CAPTURE=ROOT/'analysis/live-startup-20261105-064421'
FOLLOWUP_CAPTURE=ROOT/'analysis/live-startup-20261105-043545'


def digest(data:bytes)->str:
    return hashlib.sha256(data).hexdigest()


def event_rows(path:Path):
    for line in path.read_text(encoding='utf-8').splitlines():
        row=json.loads(line)
        payload=row.get('payload',row)
        yield payload


def events(path:Path,name:str):
    for payload in event_rows(path):
        if payload.get('event')==name:
            yield payload


def final_event(path:Path,name:str)->dict|None:
    result=None
    for payload in events(path,name):result=payload
    return result


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--capture',type=Path,default=DEFAULT_CAPTURE)
    parser.add_argument(
        '--save',type=Path,
        default=ROOT/'public/assets/native-extracted/runtime-game/Sv08s.e5s'
    )
    parser.add_argument(
        '--report',type=Path,
        default=ROOT/'analysis/native-slot8-runtime-validation.json'
    )
    parser.add_argument(
        '--end-turn-capture',type=Path,default=DEFAULT_END_TURN_CAPTURE
    )
    parser.add_argument(
        '--web-end-turn',type=Path,
        default=ROOT/'test-results/native-slot8-end-turn-web.json'
    )
    parser.add_argument(
        '--alternate-end-turn-capture',type=Path,
        default=ALTERNATE_END_TURN_CAPTURE
    )
    parser.add_argument(
        '--alternate-web-end-turn',type=Path,
        default=ROOT/'test-results/native-slot8-no-action-end-turn-web.json'
    )
    parser.add_argument(
        '--third-end-turn-capture',type=Path,
        default=THIRD_END_TURN_CAPTURE
    )
    parser.add_argument(
        '--third-web-end-turn',type=Path,
        default=ROOT/'test-results/native-slot8-third-seed-end-turn-web.json'
    )
    parser.add_argument(
        '--fourth-end-turn-capture',type=Path,
        default=FOURTH_END_TURN_CAPTURE
    )
    parser.add_argument(
        '--fourth-web-end-turn',type=Path,
        default=ROOT/'test-results/native-slot8-fifth-seed-end-turn-web.json'
    )
    parser.add_argument(
        '--sixth-end-turn-capture',type=Path,
        default=SIXTH_END_TURN_CAPTURE
    )
    parser.add_argument(
        '--sixth-web-end-turn',type=Path,
        default=ROOT/'test-results/native-slot8-sixth-seed-end-turn-web.json'
    )
    parser.add_argument(
        '--sixth-followup-capture',type=Path,
        default=SIXTH_FOLLOWUP_CAPTURE
    )
    parser.add_argument(
        '--sixth-followup-web',type=Path,
        default=ROOT/'test-results/native-slot8-sixth-seed-two-turn-web.json'
    )
    parser.add_argument(
        '--followup-capture',type=Path,default=FOLLOWUP_CAPTURE
    )
    parser.add_argument(
        '--followup-web',type=Path,
        default=ROOT/'test-results/native-slot8-two-turn-web.json'
    )
    parser.add_argument(
        '--fourth-followup-capture',type=Path,
        default=FOURTH_FOLLOWUP_CAPTURE
    )
    parser.add_argument(
        '--fourth-followup-web',type=Path,
        default=ROOT/'test-results/native-slot8-fifth-seed-two-turn-web.json'
    )
    args=parser.parse_args()
    capture=args.capture.resolve()
    save=args.save.read_bytes()
    actor_snapshot=(capture/'load-slot8-snapshot-actors.bin').read_bytes()
    state=(capture/'load-slot8-snapshot-state.bin').read_bytes()
    terrain=(capture/'load-slot8-snapshot-terrain.bin').read_bytes()
    terrain_index=json.loads(
        (ROOT/'data/scenarios/native-terrain-index.json').read_text(
            encoding='utf-8-sig'
        )
    )
    native_map=terrain_index['31']
    expected_actors=save[0x515:0x515+115*26]
    expected_terrain=bytes(native_map['terrain']['value'])
    final=final_event(capture/'events.jsonl','native-turn-state-final')
    actor_keys=('slot','unitId','x','y','hp','mp','flags')
    def verify_end_turn(capture_path:Path,web_path:Path)->tuple[dict,dict]:
        events_path=capture_path/'events.jsonl'
        event_list=list(event_rows(events_path))
        command_confirmed=any(
            row.get('event')=='action'
            and row.get('name') in {
                'confirm-post-load-command',
                'confirm-post-load-command-immediate',
            }
            for row in event_list
        )
        end_state=final_event(events_path,'native-turn-state-final')
        # Use the final repeated actor sample, not the earlier command-issued
        # snapshot. The latter captures the start of longer AI turns.
        actor_samples=list(events(events_path,'post-load-actor-sample'))
        end_sample=(actor_samples[-1] if actor_samples else None
                    or final_event(events_path,'post-load-command-snapshot'))
        web_end=json.loads(web_path.read_text(encoding='utf-8'))
        native_actors=sorted(
            [{key:row[key] for key in actor_keys}
             for row in (end_sample or {}).get('active_actors',[])],
            key=lambda row:row['slot']
        )
        web_actors=sorted(
            [{key:row[key] for key in actor_keys}
             for row in web_end.get('activeActors',[])],
            key=lambda row:row['slot']
        )
        native_state=(end_state or {}).get('state')
        native_weather=(end_state or {}).get('weather')
        def actor_fingerprint(row:dict)->tuple[tuple[int,...],...]:
            return tuple(
                tuple(actor.get(key) for key in actor_keys)
                for actor in sorted(
                    row.get('active_actors',[]),key=lambda actor:actor['slot']
                )
            )
        last_fingerprint=actor_fingerprint(end_sample or {})
        stable_actor_samples=0
        for sample in reversed(actor_samples):
            if actor_fingerprint(sample)!=last_fingerprint:break
            stable_actor_samples+=1
        checks={
            'command_confirmed':command_confirmed,
            'actors':native_actors==web_actors,
            'actor_count':len(native_actors)==web_end.get('active'),
            'stable_actor_samples':stable_actor_samples>=3,
            'rng':end_state is not None
                and end_state.get('rng')==web_end.get('rng'),
            # Battle-state +0x02 and the session.currentTurn replay value are
            # both zero-based. The HUD's one-based label is a separate field.
            'turn':native_state is not None and len(native_state)>2
                and native_state[2]==web_end.get('turn'),
            'weather':native_weather is not None
                and native_weather==web_end.get('weather'),
            'player_side':web_end.get('side')=='player',
            'no_overlap':not web_end.get('duplicates'),
            'occupancy':not web_end.get('badOccupancy'),
            'bounds':not web_end.get('badBounds'),
        }
        detail={
            'nativeCapture':str(capture_path.relative_to(ROOT)).replace(
                chr(92),'/'
            ),
            'webReport':str(web_path.relative_to(ROOT)).replace(chr(92),'/'),
            'seedRng':web_end.get('seedRng'),
            'rng':end_state.get('rng') if end_state else None,
            'stateTurn':native_state[2] if native_state else None,
            'weather':native_weather,
            'turn':web_end.get('turn'),'side':web_end.get('side'),
            'activeActors':len(native_actors),
            'actorSamples':len(actor_samples),
            'stableActorSamples':stable_actor_samples,
            'commandConfirmed':command_confirmed,
            'checks':checks,
        }
        return detail,checks
    def verify_two_turn(capture_path:Path,web_path:Path)->tuple[dict,dict]:
        events_path=capture_path/'events.jsonl'
        rows=list(event_rows(events_path))
        followup=next(
            (row for row in rows
             if row.get('event')=='action'
             and row.get('name')=='post-load-followup-command'),
            None
        )
        samples=[row for row in rows
                 if row.get('event')=='post-load-actor-sample']
        final=next(
            (row for row in reversed(rows)
             if row.get('event')=='native-turn-state-final'),
            None
        )
        web=json.loads(web_path.read_text(encoding='utf-8'))
        first_native=None
        if followup:
            first_native=next(
                (row for row in reversed(samples)
                 if row.get('observedAt',0)<followup.get('observedAt',0)),
                None
            )
        second_native=samples[-1] if samples else None
        def sample_actors(sample:dict)->list[dict]:
            return sorted(
                [{key:row[key] for key in actor_keys}
                 for row in sample.get('active_actors',[])],
                key=lambda row:row['slot']
            )
        def web_actors(turn:dict)->list[dict]:
            return sorted(
                [{key:row[key] for key in actor_keys}
                 for row in turn.get('activeActors',[])],
                key=lambda row:row['slot']
            )
        def sample_state(sample:dict)->bytes:
            return bytes.fromhex(sample.get('battle_state',''))
        first_state=sample_state(first_native) if first_native else b''
        second_state=sample_state(second_native) if second_native else b''
        final_state=(final or {}).get('state')
        checks={
            'followup_command':followup is not None,
            'first_actors':first_native is not None
                and sample_actors(first_native)==web_actors(web['first']),
            'first_active':first_native is not None
                and len(sample_actors(first_native))==web['first'].get('active'),
            'first_rng':first_native is not None
                and first_native.get('rng_state')==web['first'].get('rng'),
            'first_turn':len(first_state)>2
                and first_state[2]==web['first'].get('turn'),
            'first_weather':len(first_state)>4
                and first_state[4]==web['first'].get('weather'),
            'second_actors':second_native is not None
                and sample_actors(second_native)==web_actors(web['second']),
            'second_active':second_native is not None
                and len(sample_actors(second_native))==web['second'].get('active'),
            'second_rng':final is not None
                and final.get('rng')==web['second'].get('rng'),
            'second_turn':final_state is not None and len(final_state)>2
                and final_state[2]==web['second'].get('turn'),
            'second_weather':final is not None
                and final.get('weather')==web['second'].get('weather'),
            'second_no_overlap':not web['second'].get('duplicates'),
            'second_occupancy':not web['second'].get('badOccupancy'),
            'second_bounds':not web['second'].get('badBounds'),
        }
        detail={
            'nativeCapture':str(capture_path.relative_to(ROOT)).replace(
                chr(92),'/'
            ),
            'webReport':str(web_path.relative_to(ROOT)).replace(chr(92),'/'),
            'firstStateTurn':first_state[2] if len(first_state)>2 else None,
            'firstWeather':first_state[4] if len(first_state)>4 else None,
            'firstRng':first_native.get('rng_state') if first_native else None,
            'secondStateTurn':second_state[2] if len(second_state)>2 else None,
            'secondWeather':second_state[4] if len(second_state)>4 else None,
            'secondRng':final.get('rng') if final else None,
            'secondActive':len(sample_actors(second_native)) if second_native else 0,
            'checks':checks,
        }
        return detail,checks
    end_turns=[]
    end_turn_checks:dict[str,bool]={}
    for name,capture_path,web_path in [
        ('acting',args.end_turn_capture,args.web_end_turn),
        ('no-action',args.alternate_end_turn_capture,
         args.alternate_web_end_turn),
        ('movement',args.third_end_turn_capture,args.third_web_end_turn),
        ('weather-4',args.fourth_end_turn_capture,
         args.fourth_web_end_turn),
        ('no-movement-2',args.sixth_end_turn_capture,
         args.sixth_web_end_turn),
    ]:
        detail,cases=verify_end_turn(
            capture_path.resolve(),web_path.resolve()
        )
        detail['branch']=name
        end_turns.append(detail)
        for key,value in cases.items():end_turn_checks[f'{name}_{key}']=value
    two_turn,two_turn_cases=verify_two_turn(
        args.followup_capture.resolve(),args.followup_web.resolve()
    )
    weather4_two_turn,weather4_two_turn_cases=verify_two_turn(
        args.fourth_followup_capture.resolve(),
        args.fourth_followup_web.resolve()
    )
    no_movement_two_turn,no_movement_two_turn_cases=verify_two_turn(
        args.sixth_followup_capture.resolve(),
        args.sixth_followup_web.resolve()
    )
    two_turn_checks={
        f'two-turn_{key}':value for key,value in two_turn_cases.items()
    }
    two_turn_checks.update({
        f'two-turn-weather4_{key}':value
        for key,value in weather4_two_turn_cases.items()
    })
    two_turn_checks.update({
        f'two-turn-no-movement2_{key}':value
        for key,value in no_movement_two_turn_cases.items()
    })
    checks={
        'map_id':state[0]==31,
        'turn_plus_one':final is not None
            and final.get('state',[None]*3)[2]==1,
        'rng':final is not None and final.get('rng')==352689921,
        'weather':final is not None and final.get('weather')==3,
        'actor_records':actor_snapshot==expected_actors,
        'actor_count':len(actor_snapshot)==115*26,
        'terrain':terrain==expected_terrain,
        'terrain_size':len(terrain)==native_map['width']*native_map['height'],
        'dimensions':native_map['width']==20 and native_map['height']==32,
        **end_turn_checks,
        **two_turn_checks,
    }
    report={
        'capture':str(capture.relative_to(ROOT)).replace(chr(92),'/'),
        'save':str(args.save.relative_to(ROOT)).replace(chr(92),'/'),
        'status':'verified' if all(checks.values()) else 'open',
        'checks':checks,
        'hashes':{
            'save':digest(save),'actorSnapshot':digest(actor_snapshot),
            'terrain':digest(terrain),'state':digest(state),
        },
        'map':{
            'id':31,'width':native_map['width'],'height':native_map['height'],
        },
        'turn':(final.get('state',[None]*3)[2]+1) if final else None,
        'rng':final.get('rng') if final else None,
        'weather':final.get('weather') if final else None,
        'endTurn':end_turns[0],
        'endTurns':end_turns,
        'twoTurn':two_turn,
        'twoTurns':[two_turn,weather4_two_turn,no_movement_two_turn],
        'boundary':
            'This validates the captured stable actor/terrain/load state and '
            'five fixed-seed end-turn branches (acting, no-action, movement, '
            'weather-4 and no-movement-2) plus three two-turn follow-up replays. '
            'It does not '
            'claim every later story or AI action on map 31.',
    }
    encoded=json.dumps(report,indent=2)+chr(10)
    print(encoded,end='')
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(encoded,encoding='utf-8')
    if report['status']!='verified':
        raise SystemExit('native slot-8 runtime validation failed')


if __name__=='__main__':main()
