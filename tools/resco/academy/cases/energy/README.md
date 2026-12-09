# Energy and environmental examples in RESCO Studio 1.5.0

| File | Classification | Reproducible check |
|---|---|---|
| `solar-battery.json` | Synthetic | Supply 1 MWh in each period with charging and discharging efficiency of 0.9. The 2.23456790 MW solar investment costs 223.45679012 CU. |
| `wind-line.json` | Synthetic | Constant 0.5 wind availability and a 10% line loss require one MW over periods of two and one hours. Investment costs 100 CU. |
| `hydrogen.json` | Synthetic | Produce 10 kg, dispatch it with a 10% delivery loss, store and then serve 9 kg. Electrolysis and conditioning draw 0.52 MWh. Objective 144 CU. |
| `ammonia.json` | Synthetic | Produce and deliver 100 kg NH₃ with explicit hydrogen, nitrogen and electricity use. Objective 361.97062803 CU. |
| `canberra.json` | Public meteorology with illustrative power system | Run a 48-hour solar, wind and battery capacity-planning case in Canberra. The load, site area, plant characteristics and prices are synthetic. |
| `canberra-power.csv` | Public reanalysis | 48 unmodified hourly published values of solar irradiation and wind speed at 10 m above ground. |

Canberra weather source is the NASA Langley Research Center POWER Project. Query coordinate 149.13°E, 35.28°S and dates 15–16 January 2024 in UTC. The source returned products MERRA2, SYN1DEG, POWER and API version 2.10.5. RESCO retains all 48 ordered observations with no missing values. Hourly GHI is Wh/m² over one hour, numerically equal to the hourly mean in W/m². The sample extrapolates 10 m grid wind to 80 m using the stated power law `v80 = v10 × 8^0.14` and a synthetic curve. The power case uses 0.15 MWh per hour, a PV performance ratio of 0.8, and an illustrative battery. Treat the two-day result as a reproducible weather-ingestion demonstration. Plant measurements, annual resource assessment and local project economics require additional data.

NASA POWER data have no restrictions on use and ask for acknowledgment. The source received no RESCO project input. Retrieve from the links below or use the included CSV entirely offline.

- [NASA POWER hourly data documentation](https://power.larc.nasa.gov/docs/services/api/temporal/hourly/)
- [NASA POWER data access and attribution](https://power.larc.nasa.gov/docs/about/)
- [Exact Canberra data query](https://power.larc.nasa.gov/api/temporal/hourly/point?parameters=ALLSKY_SFC_SW_DWN%2CWS10M&community=RE&longitude=149.13&latitude=-35.28&start=20240115&end=20240116&time-standard=UTC&format=JSON)
- [IPCC AR6 WGI Chapter 7, Table 7.15](https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-7/)

Academy distribution: environmental-screening.json is not included in this download; the published software has its original example. NASA POWER attribution: https://power.larc.nasa.gov/docs/referencing/ ; use conditions: https://registry.opendata.aws/nasa-power/. Original retrieval date is not recorded in this teaching copy.
