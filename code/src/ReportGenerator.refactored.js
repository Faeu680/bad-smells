export class ReportGenerator {
  constructor(database) {
    this.db = database;
  }

  /**
   * Gera um relatório de itens baseado no tipo e no usuário.
   * - Admins veem tudo.
   * - Users comuns só veem itens com valor <= 500.
   */
  generateReport(reportType, user, items) {
    const formatter = this.getFormatter(reportType);
    if (!formatter) {
      throw new Error(`Unsupported report type: ${reportType}`);
    }

    let report = formatter.header(user);
    let total = 0;

    for (const item of items) {
      if (!this.shouldIncludeItem(user, item)) {
        continue;
      }

      const isPriority = this.markPriorityIfNeeded(user, item);
      report += formatter.row(item, { user, isPriority });
      total += item.value;
    }

    report += formatter.footer(total);
    return report.trim();
  }

  getFormatter(reportType) {
    const formatters = {
      CSV: {
        header: () => 'ID,NOME,VALOR,USUARIO\n',
        row: (item, { user }) =>
          `${item.id},${item.name},${item.value},${user.name}\n`,
        footer: (total) => `\nTotal,,\n${total},,\n`,
      },
      HTML: {
        header: (user) =>
          [
            '<html><body>',
            '<h1>Relatório</h1>',
            `<h2>Usuário: ${user.name}</h2>`,
            '<table>',
            '<tr><th>ID</th><th>Nome</th><th>Valor</th></tr>',
            '',
          ].join('\n'),
        row: (item, { isPriority }) => {
          const style = isPriority ? ' style="font-weight:bold;"' : '';
          return `<tr${style}><td>${item.id}</td><td>${item.name}</td><td>${item.value}</td></tr>\n`;
        },
        footer: (total) =>
          ['</table>', `<h3>Total: ${total}</h3>`, '</body></html>\n'].join(
            '\n',
          ),
      },
    };

    return formatters[reportType];
  }

  shouldIncludeItem(user, item) {
    if (user.role === 'ADMIN') {
      return true;
    }

    if (user.role === 'USER') {
      return item.value <= 500;
    }

    return false;
  }

  markPriorityIfNeeded(user, item) {
    if (user.role === 'ADMIN' && item.value > 1000) {
      item.priority = true;
      return true;
    }

    return Boolean(item.priority);
  }
}